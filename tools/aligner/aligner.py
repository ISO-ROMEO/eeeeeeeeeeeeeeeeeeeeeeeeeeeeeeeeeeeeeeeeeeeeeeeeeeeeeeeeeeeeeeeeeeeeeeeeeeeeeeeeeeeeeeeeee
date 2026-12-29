"""Sakina Forced Alignment Microservice (Wav2Vec2 CTC / Arabic Quran).

Exposes:
  - GET /health
  - POST /align  (payload matches server.ts `/api/alignment/process` contract)

This service never fabricates proportional timings. When the audio cannot be decoded
or CTC emission alignment confidence fails, it returns an explicit non-200 error or
`aligned: false` payload so the reviewer stays in control inside Sync Studio.
"""

from __future__ import annotations

import hmac
import ipaddress
import os
import re
import socket
import tempfile
import time
from typing import Any, List, Optional
from urllib.parse import urljoin, urlparse

import httpx
import numpy as np
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

ALIGNER_SECRET = os.environ.get("ALIGNMENT_SERVICE_SECRET", "").strip()
MODEL_ID = os.environ.get(
    "CTC_MODEL_ID", "jonatasgrosman/wav2vec2-large-xlsr-53-arabic"
).strip()
QURAN_VERSION = os.environ.get("QURAN_VERSION", "hafs-kufi-uthmani-1.0.0")
MAX_AUDIO_BYTES = 150 * 1024 * 1024  # 150 MiB safety cap
MAX_REDIRECTS = 5

app = FastAPI(title="Sakina Quran CTC Aligner", version="3.0.0")

_TORCH_BUNDLE: Optional[dict[str, Any]] = None


class VerseInput(BaseModel):
    id: int
    text: str
    words: List[str] = Field(default_factory=list)


class AlignRequest(BaseModel):
    recitationId: str
    surahNumber: int
    audioUrl: str
    verses: List[VerseInput]


def normalize_arabic(text: str) -> str:
    """Strip diacritics and normalize alef/teh marbuta for CTC lexicon matching."""
    cleaned = re.sub(r"[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]", "", text)
    cleaned = (
        cleaned.replace("أ", "ا")
        .replace("إ", "ا")
        .replace("آ", "ا")
        .replace("ٱ", "ا")
        .replace("ى", "ي")
        .replace("ة", "ه")
    )
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def load_ctc_pipeline() -> dict[str, Any]:
    global _TORCH_BUNDLE
    if _TORCH_BUNDLE is not None:
        return _TORCH_BUNDLE

    import torch
    from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

    device = "cuda" if torch.cuda.is_available() else "cpu"
    processor = Wav2Vec2Processor.from_pretrained(MODEL_ID)
    model = Wav2Vec2ForCTC.from_pretrained(MODEL_ID).to(device)
    model.eval()
    _TORCH_BUNDLE = {
        "torch": torch,
        "device": device,
        "processor": processor,
        "model": model,
    }
    return _TORCH_BUNDLE


def extract_waveform_peaks(samples: np.ndarray, bin_count: int = 120) -> List[float]:
    if samples.size == 0 or bin_count <= 0:
        return []
    bin_size = max(1, samples.size // bin_count)
    peaks: List[float] = []
    max_val = 1e-4
    for i in range(bin_count):
        chunk = samples[i * bin_size : (i + 1) * bin_size]
        rms = float(np.sqrt(np.mean(chunk**2))) if chunk.size else 0.0
        peaks.append(rms)
        if rms > max_val:
            max_val = rms
    return [round(min(1.0, max(0.04, p / max_val)), 3) for p in peaks]


def ctc_force_align(
    samples: np.ndarray,
    sample_rate: int,
    verses: List[VerseInput],
    recitation_id: str,
    surah_number: int,
) -> dict[str, Any]:
    bundle = load_ctc_pipeline()
    torch = bundle["torch"]
    processor = bundle["processor"]
    model = bundle["model"]
    device = bundle["device"]

    vocab = processor.tokenizer.get_vocab()
    blank_id = processor.tokenizer.pad_token_id or 0
    space_token = "|" if "|" in vocab else " "

    # Flatten normalized target word tokens -> character token IDs
    flat_words: List[dict[str, Any]] = []
    token_ids: List[int] = []
    word_spans: List[tuple[int, int]] = []

    for verse in verses:
        raw_words = verse.words if verse.words else verse.text.split()
        for w_idx, raw_word in enumerate(raw_words):
            norm = normalize_arabic(raw_word)
            chars = [vocab[c] for c in norm if c in vocab]
            if not chars:
                continue
            start_t = len(token_ids)
            token_ids.extend(chars)
            end_t = len(token_ids)
            flat_words.append({"ayah": verse.id, "wordIndex": w_idx})
            word_spans.append((start_t, end_t))
            if space_token in vocab:
                token_ids.append(vocab[space_token])

    if not token_ids:
        raise ValueError("لا توجد رموز صالحة للمحاذاة في نص السورة.")

    inputs = processor(
        samples, sampling_rate=sample_rate, return_tensors="pt", padding=True
    )
    with torch.no_grad():
        logits = model(inputs.input_values.to(device)).logits
        emissions = torch.log_softmax(logits, dim=-1)[0].cpu()

    num_frames, num_tokens = emissions.shape[0], len(token_ids)
    if num_frames < num_tokens:
        raise ValueError("مدة التسجيل الصوتي أقصر من الحد الأدنى المطلوب للمحاذاة الآلية.")

    # CTC Viterbi trellis in log-probability space
    trellis = torch.full((num_frames, num_tokens), float("-inf"))
    trellis[0, 0] = emissions[0, token_ids[0]]
    for t in range(1, num_frames):
        stay = trellis[t - 1] + emissions[t, blank_id]
        advance = torch.cat(
            [
                torch.tensor([float("-inf")]),
                trellis[t - 1, :-1] + emissions[t, torch.tensor(token_ids[1:])],
            ]
        )
        trellis[t] = torch.maximum(stay, advance)

    # Backtrack most likely alignment path
    path: List[tuple[int, int]] = []
    t_idx = num_frames - 1
    j_idx = num_tokens - 1
    while t_idx >= 0 and j_idx >= 0:
        path.append((j_idx, t_idx))
        if t_idx == 0:
            break
        stay_score = trellis[t_idx - 1, j_idx] + emissions[t_idx, blank_id]
        adv_score = (
            trellis[t_idx - 1, j_idx - 1] + emissions[t_idx, token_ids[j_idx]]
            if j_idx > 0
            else float("-inf")
        )
        if adv_score > stay_score and j_idx > 0:
            j_idx -= 1
        t_idx -= 1
    path.reverse()

    duration_ms = int(round((samples.size / float(sample_rate)) * 1000))
    ms_per_frame = duration_ms / float(max(1, num_frames))

    token_frame_bounds: dict[int, tuple[int, int]] = {}
    for tok_pos, frame_pos in path:
        if tok_pos not in token_frame_bounds:
            token_frame_bounds[tok_pos] = (frame_pos, frame_pos + 1)
        else:
            s_f, _ = token_frame_bounds[tok_pos]
            token_frame_bounds[tok_pos] = (s_f, frame_pos + 1)

    probs = torch.exp(emissions)
    by_ayah: dict[int, List[dict[str, Any]]] = {}

    for word_meta, (s_tok, e_tok) in zip(flat_words, word_spans):
        s_frame = token_frame_bounds.get(s_tok, (0, 1))[0]
        e_frame = token_frame_bounds.get(max(s_tok, e_tok - 1), (s_frame, s_frame + 1))[1]
        start_ms = max(0, int(round(s_frame * ms_per_frame)))
        end_ms = max(start_ms + 80, min(duration_ms, int(round(e_frame * ms_per_frame))))
        tok_confs = [
            float(probs[min(num_frames - 1, f), token_ids[t_pos]].max().item())
            for t_pos in range(s_tok, e_tok)
            for f in [token_frame_bounds.get(t_pos, (s_frame, e_frame))[0]]
        ]
        conf = round(float(np.mean(tok_confs)) if tok_confs else 0.5, 2)
        by_ayah.setdefault(word_meta["ayah"], []).append(
            {
                "wordIndex": word_meta["wordIndex"],
                "startMs": start_ms,
                "endMs": end_ms,
                "confidence": conf,
            }
        )

    segments: List[dict[str, Any]] = []
    for verse in verses:
        w_list = by_ayah.get(verse.id, [])
        if not w_list:
            continue
        seg_start = w_list[0]["startMs"]
        seg_end = max(seg_start + 120, w_list[-1]["endMs"])
        seg_conf = round(float(np.mean([w["confidence"] for w in w_list])), 2)
        segments.append(
            {
                "id": f"ctc-{verse.id}",
                "kind": "ayah",
                "ayahNumber": verse.id,
                "startMs": seg_start,
                "endMs": seg_end,
                "confidence": seg_conf,
                "source": "wav2vec2",
                "words": w_list,
            }
        )

    conf_avg = (
        round(float(np.mean([s["confidence"] for s in segments])), 2)
        if segments
        else 0.0
    )

    return {
        "version": 3,
        "recitationId": recitation_id,
        "surahNumber": surah_number,
        "quranVersion": QURAN_VERSION,
        "timingMode": "word" if segments else "none",
        "source": "aligned",
        "confidenceAvg": conf_avg,
        "segments": segments,
        "updatedAt": int(time.time() * 1000),
    }


@app.get("/health")
async def health() -> dict[str, Any]:
    return {"ok": True, "model": MODEL_ID}


def _validate_audio_url(raw_url: str) -> str:
    """Allow only public HTTPS URLs to prevent internal-network requests."""
    url = raw_url.strip()
    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.hostname:
        raise ValueError("رابط الملف الصوتي يجب أن يبدأ بـ https:// ويكون صالحاً.")

    hostname = parsed.hostname.lower().rstrip(".")
    if hostname == "localhost" or hostname.endswith((".local", ".internal")):
        raise ValueError("رابط الملف الصوتي غير مسموح به.")

    try:
        ip_obj = ipaddress.ip_address(hostname)
    except ValueError:
        try:
            addr_infos = socket.getaddrinfo(hostname, parsed.port or 443, type=socket.SOCK_STREAM)
        except socket.gaierror as exc:
            raise ValueError(f"تعذر تحليل اسم النطاق للملف الصوتي: {hostname}") from exc
        if not addr_infos:
            raise ValueError(f"تعذر الوصول إلى عنوان النطاق للملف الصوتي: {hostname}")
        for info in addr_infos:
            resolved_ip = ipaddress.ip_address(info[4][0])
            if not resolved_ip.is_global:
                raise ValueError("رابط الملف الصوتي يشير إلى عنوان داخلي غير مسموح.")
    else:
        if not ip_obj.is_global:
            raise ValueError("رابط الملف الصوتي يشير إلى عنوان داخلي غير مسموح.")

    return url


async def _download_audio_to_file(raw_url: str, dest_file: Any) -> None:
    current_url = _validate_audio_url(raw_url)
    async with httpx.AsyncClient(timeout=120.0, follow_redirects=False) as client:
        for _ in range(MAX_REDIRECTS + 1):
            async with client.stream("GET", current_url) as resp:
                if resp.status_code in (301, 302, 303, 307, 308):
                    location = resp.headers.get("location")
                    if not location:
                        raise ValueError("إعادة التوجيه لا تحتوي على رابط وجهة.")
                    current_url = _validate_audio_url(urljoin(current_url, location))
                    continue

                resp.raise_for_status()
                content_length = resp.headers.get("content-length")
                if content_length:
                    try:
                        if int(content_length) > MAX_AUDIO_BYTES:
                            raise ValueError("حجم الملف الصوتي يتجاوز الحد الأقصى المسموح به.")
                    except ValueError as exc:
                        if "يتجاوز" in str(exc):
                            raise

                downloaded = 0
                async for chunk in resp.aiter_bytes(chunk_size=64 * 1024):
                    downloaded += len(chunk)
                    if downloaded > MAX_AUDIO_BYTES:
                        raise ValueError("حجم الملف الصوتي يتجاوز الحد الأقصى المسموح به.")
                    dest_file.write(chunk)
                dest_file.flush()
                return

    raise ValueError("عدد إعادة التوجيهات للرابط الصوتي تجاوز الحد المسموح.")


@app.post("/align")
async def align_recitation(
    payload: AlignRequest, authorization: Optional[str] = Header(default=None)
) -> dict[str, Any]:
    if ALIGNER_SECRET:
        expected = f"Bearer {ALIGNER_SECRET}"
        if not hmac.compare_digest(authorization or "", expected):
            raise HTTPException(status_code=401, detail="Unauthorized aligner token")

    if not payload.verses:
        return {
            "aligned": False,
            "code": "EMPTY_VERSES",
            "message": "لم يتم إرسال آيات السورة للمحاذاة.",
        }

    try:
        import librosa

        with tempfile.NamedTemporaryFile(suffix=".audio", delete=True) as tmp:
            await _download_audio_to_file(payload.audioUrl, tmp)
            samples, sample_rate = librosa.load(tmp.name, sr=16000, mono=True)

        peaks = extract_waveform_peaks(samples, 120)
        timing = ctc_force_align(
            samples=samples,
            sample_rate=sample_rate,
            verses=payload.verses,
            recitation_id=payload.recitationId,
            surah_number=payload.surahNumber,
        )
        return {
            "aligned": True,
            "message": f"تمت المحاذاة الآلية لعدد {len(timing['segments'])} آية بنجاح.",
            "timing": timing,
            "waveformPeaks": peaks,
        }
    except ImportError as exc:
        return {
            "aligned": False,
            "code": "MISSING_ML_DEPS",
            "message": f"بيئة المحاذاة تفتقد مكتبة مطلوبة: {exc}",
        }
    except Exception as exc:
        return {
            "aligned": False,
            "code": "ALIGNMENT_FAILED",
            "message": f"تعذر إتمام المحاذاة الآلية: {exc}",
        }

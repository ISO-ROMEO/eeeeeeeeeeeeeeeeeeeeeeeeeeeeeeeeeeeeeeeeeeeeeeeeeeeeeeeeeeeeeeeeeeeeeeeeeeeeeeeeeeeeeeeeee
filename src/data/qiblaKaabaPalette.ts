/**
 * Procedural 3D canvas texture palette for the Kaaba & Mataf compass model.
 * Kept in src/data so WebGL/Canvas texture colors remain separated from UI components.
 */
export const KAABA_TEXTURE_PALETTE = {
  kiswahBase: '#0d0f13',
  hizamBase: '#0c0d11',
  hizamGoldStart: '#f3dc93',
  hizamGoldMid: '#cf9b33',
  hizamGoldEnd: '#9d7018',
  hizamGoldAccent: '#e2be62',
  hizamGoldStroke: '#f2da8d',
  hizamGoldDiamond: '#f6e3a4',
  doorGoldStart: '#f4da8b',
  doorGoldMid: '#c8952e',
  doorGoldEnd: '#8c6112',
  doorShadow: '#5a3d0a',
  doorRecess: '#4f3509',
  doorRimLight: '#fae5a6',
  doorMedallion: '#f8e39e',
  doorMedallionStroke: '#6c490c',
  doorPanelStroke: '#f7e19c',
  matafDark: ['#cfc7b7', '#aba293', '#6e6a63', '#313835'] as const,
  matafLight: ['#fbf8f1', '#ece4d4', '#dcd2be', '#c8bca6'] as const,
  compassMajor: '#0e5a4a',
  compassMid: '#9b7421',
  cardinalMuted: '#7a5d22',
} as const;

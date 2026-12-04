// Every rule points to a source. Section numbers follow the ADA Standards of Care structure;
// they must be re-verified against the published 2026 text (listed in docs/LIMITATIONS).

export interface Source {
  id: string;
  label: string;
  detail: string;
}

export const SOURCES: Record<string, Source> = {
  ADA_GLYCEMIC: {
    id: 'ADA_GLYCEMIC',
    label: 'ADA Standards of Care in Diabetes 2026, Glycemic Goals and Hypoglycemia',
    detail:
      'General targets for many non-pregnant adults: pre-meal 80-130 mg/dL, peak post-meal <180 mg/dL; goals must be individualised by the care team. Hypoglycemia level 1 <70 mg/dL, level 2 <54 mg/dL.',
  },
  ADA_NUTRITION: {
    id: 'ADA_NUTRITION',
    label: 'ADA Standards of Care in Diabetes 2026, Facilitating Positive Health Behaviors (nutrition therapy)',
    detail:
      'Emphasise non-starchy vegetables, legumes, whole grains and minimally processed carbohydrate with fibre; minimise added sugars and refined grains; prefer water over sugar-sweetened beverages; eating pattern individualised (e.g. Mediterranean-style).',
  },
  ADA_DATA: {
    id: 'ADA_DATA',
    label: 'ADA Standards of Care 2026, Diabetes Technology / glucose monitoring',
    detail:
      'Glucose values are interpretable only with timing relative to meals; structured pre/post-meal pairs support pattern review with the care team.',
  },
  IWGDF_PREVENTION: {
    id: 'IWGDF_PREVENTION',
    label: 'IWGDF Guidelines 2023, Prevention of foot ulcers in persons with diabetes',
    detail:
      'Instruct the person at risk to inspect both feet daily, including between the toes, and to contact a health professional promptly when a pre-ulcerative sign or new problem is found.',
  },
  ADA_FOOT: {
    id: 'ADA_FOOT',
    label: 'ADA Standards of Care 2026, Retinopathy, Neuropathy, and Foot Care',
    detail: 'Foot self-care education and regular professional foot examination for people with diabetes.',
  },
  TOOL_QC: {
    id: 'TOOL_QC',
    label: 'GlucoFoot image quality check (engineering heuristic, not clinically calibrated)',
    detail:
      'Mean brightness, share of clipped pixels and variance of the Laplacian (blur). Thresholds were set on synthetic and test images only.',
  },
  TOOL_CMP: {
    id: 'TOOL_CMP',
    label: 'GlucoFoot day-to-day colour comparison (engineering heuristic, not clinically validated)',
    detail:
      'Compares a 16x16 grid of brightness-normalised colour and redness between two checks of the same foot. Sensitive to lighting and position; it flags differences, it does not identify lesions.',
  },
};

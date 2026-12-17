# Topics in Test-Time Adaptation

Topic-oriented index generated automatically from [`data/papers.yml`](data/papers.yml). You can also filter by multiple topics interactively on the [Awesome TTA Website](https://0917ray.github.io/Awesome-Test-Time-Adaptation/).

<a id="entropy-minimization"></a>

## Entropy Minimization

Methods driven by prediction Shannon entropy, marginal view entropy, or confidence-selected entropy minimization.

- [**A-TPT**](README.md#atpt) (*A-TPT: Angular Diversity Calibration Properties for Test-Time Prompt Tuning of Vision-Language Models*, ICLR 2026) — Calibrated VLM prompt tuning via hyperspherical angular diversity (max-min pairwise angle).
- [**Ramen**](README.md#ramen) (*Ramen: Robust Test-Time Adaptation of Vision-Language Models with Active Sample Selection*, CVPR 2026) — Active sample selection & embedding-gradient cache for mixed-domain VLMs.
- [**O-TPT**](README.md#otpt) (*O-TPT: Orthogonality Constraints for Calibrating Test-time Prompt Tuning in Vision-Language Models*, CVPR 2025, Highlight) — Calibrated VLM prompt tuning via orthogonality constraints on class text embeddings.
- [**R-TPT**](README.md#rtpt) (*R-TPT: Improving Adversarial Robustness of Vision-Language Models through Test-Time Prompt Tuning*, CVPR 2025) — Adversarially robust VLM prompt tuning via pointwise entropy & reliability ensembling.
- [**C-TPT**](README.md#ctpt) (*C-TPT: Calibrated Test-Time Prompt Tuning for Vision-Language Models via Text Feature Dispersion*, ICLR 2024) — Calibrated VLM prompt tuning via Average Text Feature Dispersion (ATFD) maximization.
- [**SAR**](README.md#sar) (*Towards Stable Test-Time Adaptation in Dynamic Wild World*, ICLR 2023, Oral) — Sharpness-aware & reliable entropy minimization under wild shifts.
- [**EATA**](README.md#eata) (*Efficient Test-Time Model Adaptation without Forgetting*, ICML 2022) — Active reliable/non-redundant sample selection + Fisher anti-forgetting.
- [**MEMO**](README.md#memo) (*MEMO: Test Time Robustness via Adaptation and Augmentation*, NeurIPS 2022) — Single-sample marginal entropy minimization across augmented views.
- [**TPT**](README.md#tpt) (*Test-Time Prompt Tuning for Zero-Shot Generalization in Vision-Language Models*, NeurIPS 2022) — Single-sample prompt tuning for VLMs (CLIP) with confidence selection.
- [**Tent**](README.md#tent) (*Tent: Fully Test-Time Adaptation by Entropy Minimization*, ICLR 2021, Spotlight) — Online batch entropy minimization on BN affine parameters.

<a id="online-stream"></a>

## Online Stream

Methods updating model statistics or parameters online across incoming unlabeled test batches or streams.

- [**Ramen**](README.md#ramen) (*Ramen: Robust Test-Time Adaptation of Vision-Language Models with Active Sample Selection*, CVPR 2026) — Active sample selection & embedding-gradient cache for mixed-domain VLMs.
- [**TEA**](README.md#tea) (*TEA: Test-time Energy Adaptation*, CVPR 2024) — Energy-based model transformation & test energy distribution alignment.
- [**SAR**](README.md#sar) (*Towards Stable Test-Time Adaptation in Dynamic Wild World*, ICLR 2023, Oral) — Sharpness-aware & reliable entropy minimization under wild shifts.
- [**EATA**](README.md#eata) (*Efficient Test-Time Model Adaptation without Forgetting*, ICML 2022) — Active reliable/non-redundant sample selection + Fisher anti-forgetting.
- [**Tent**](README.md#tent) (*Tent: Fully Test-Time Adaptation by Entropy Minimization*, ICLR 2021, Spotlight) — Online batch entropy minimization on BN affine parameters.

<a id="single-sample"></a>

## Single-Sample

Methods capable of adapting from a single test example (instance-wise augmentation or batch-size-1 streams).

- [**A-TPT**](README.md#atpt) (*A-TPT: Angular Diversity Calibration Properties for Test-Time Prompt Tuning of Vision-Language Models*, ICLR 2026) — Calibrated VLM prompt tuning via hyperspherical angular diversity (max-min pairwise angle).
- [**O-TPT**](README.md#otpt) (*O-TPT: Orthogonality Constraints for Calibrating Test-time Prompt Tuning in Vision-Language Models*, CVPR 2025, Highlight) — Calibrated VLM prompt tuning via orthogonality constraints on class text embeddings.
- [**R-TPT**](README.md#rtpt) (*R-TPT: Improving Adversarial Robustness of Vision-Language Models through Test-Time Prompt Tuning*, CVPR 2025) — Adversarially robust VLM prompt tuning via pointwise entropy & reliability ensembling.
- [**C-TPT**](README.md#ctpt) (*C-TPT: Calibrated Test-Time Prompt Tuning for Vision-Language Models via Text Feature Dispersion*, ICLR 2024) — Calibrated VLM prompt tuning via Average Text Feature Dispersion (ATFD) maximization.
- [**SAR**](README.md#sar) (*Towards Stable Test-Time Adaptation in Dynamic Wild World*, ICLR 2023, Oral) — Sharpness-aware & reliable entropy minimization under wild shifts.
- [**MEMO**](README.md#memo) (*MEMO: Test Time Robustness via Adaptation and Augmentation*, NeurIPS 2022) — Single-sample marginal entropy minimization across augmented views.
- [**TPT**](README.md#tpt) (*Test-Time Prompt Tuning for Zero-Shot Generalization in Vision-Language Models*, NeurIPS 2022) — Single-sample prompt tuning for VLMs (CLIP) with confidence selection.

<a id="stability-anti-forgetting"></a>

## Stability & Anti-Forgetting

Methods addressing unreliable gradients, catastrophic forgetting, flat minima, or wild distribution shifts.

- [**SAR**](README.md#sar) (*Towards Stable Test-Time Adaptation in Dynamic Wild World*, ICLR 2023, Oral) — Sharpness-aware & reliable entropy minimization under wild shifts.
- [**EATA**](README.md#eata) (*Efficient Test-Time Model Adaptation without Forgetting*, ICML 2022) — Active reliable/non-redundant sample selection + Fisher anti-forgetting.

<a id="vlm-prompt"></a>

## VLM & Prompt

Methods adapting pretrained Vision-Language Models (such as CLIP) via test-time prompt tuning or caches.

- [**A-TPT**](README.md#atpt) (*A-TPT: Angular Diversity Calibration Properties for Test-Time Prompt Tuning of Vision-Language Models*, ICLR 2026) — Calibrated VLM prompt tuning via hyperspherical angular diversity (max-min pairwise angle).
- [**Ramen**](README.md#ramen) (*Ramen: Robust Test-Time Adaptation of Vision-Language Models with Active Sample Selection*, CVPR 2026) — Active sample selection & embedding-gradient cache for mixed-domain VLMs.
- [**O-TPT**](README.md#otpt) (*O-TPT: Orthogonality Constraints for Calibrating Test-time Prompt Tuning in Vision-Language Models*, CVPR 2025, Highlight) — Calibrated VLM prompt tuning via orthogonality constraints on class text embeddings.
- [**R-TPT**](README.md#rtpt) (*R-TPT: Improving Adversarial Robustness of Vision-Language Models through Test-Time Prompt Tuning*, CVPR 2025) — Adversarially robust VLM prompt tuning via pointwise entropy & reliability ensembling.
- [**C-TPT**](README.md#ctpt) (*C-TPT: Calibrated Test-Time Prompt Tuning for Vision-Language Models via Text Feature Dispersion*, ICLR 2024) — Calibrated VLM prompt tuning via Average Text Feature Dispersion (ATFD) maximization.
- [**TPT**](README.md#tpt) (*Test-Time Prompt Tuning for Zero-Shot Generalization in Vision-Language Models*, NeurIPS 2022) — Single-sample prompt tuning for VLMs (CLIP) with confidence selection.

<a id="energy-generative"></a>

## Energy & Generative

Methods aligning test distributions through energy-based models (EBMs) or generative objectives.

- [**TEA**](README.md#tea) (*TEA: Test-time Energy Adaptation*, CVPR 2024) — Energy-based model transformation & test energy distribution alignment.

<a id="mixed-domain-tta"></a>

## Mixed-Domain TTA

Methods adapting robustly to heterogeneous test streams drawn from multiple mixed domains without domain labels.

- [**Ramen**](README.md#ramen) (*Ramen: Robust Test-Time Adaptation of Vision-Language Models with Active Sample Selection*, CVPR 2026) — Active sample selection & embedding-gradient cache for mixed-domain VLMs.

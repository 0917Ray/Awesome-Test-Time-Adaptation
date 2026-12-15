<div align="center">

# 🧭 Awesome Test-Time Adaptation

[![Awesome](https://awesome.re/badge-flat2.svg)](https://awesome.re)
[![Website](https://img.shields.io/badge/Website-Interactive%20Explorer-02797C?logo=googlechrome&logoColor=white)](https://0917ray.github.io/Awesome-Test-Time-Adaptation/)
[![GitHub stars](https://img.shields.io/github/stars/0917Ray/Awesome-Test-Time-Adaptation?style=social)](https://github.com/0917Ray/Awesome-Test-Time-Adaptation/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/0917Ray/Awesome-Test-Time-Adaptation?logo=github)](https://github.com/0917Ray/Awesome-Test-Time-Adaptation/commits/main)
[![License: CC0-1.0](https://img.shields.io/badge/License-CC0--1.0-blue.svg)](LICENSE)

**A curated, proceedings-verified collection of landmark Test-Time Adaptation (TTA) papers.**

🌐 **Interactive Website (Multi-Select Filter, Search & One-Click BibTeX):** [https://0917ray.github.io/Awesome-Test-Time-Adaptation/](https://0917ray.github.io/Awesome-Test-Time-Adaptation/)

</div>

---

## 🔎 Browse Options

> 💡 **Tip:** Visit the [**Interactive Web Explorer**](https://0917ray.github.io/Awesome-Test-Time-Adaptation/) to filter papers simultaneously across multiple **years**, **venues**, and **research topics**, switch between **English / 中文**, and copy verified **BibTeX** citations in one click.

### By Topic

See [**TOPICS.md**](TOPICS.md) for the complete topic-grouped index.

| Topic | Focus & Formulation | Methods |
| :--- | :--- | :--- |
| [**Entropy&nbsp;Minimization**](TOPICS.md#entropy-minimization) | Driven by prediction Shannon entropy, marginal view entropy, or confidence-selected entropy minimization | [Tent](#tent) · [EATA](#eata) · [MEMO](#memo) · [TPT](#tpt) · [SAR](#sar) |
| [**Online&nbsp;Stream**](TOPICS.md#online-stream) | Updating model statistics or parameters online across incoming unlabeled test batches or streams | [Tent](#tent) · [EATA](#eata) · [SAR](#sar) · [TEA](#tea) |
| [**Single-Sample**](TOPICS.md#single-sample) | Adapting from a single test example (instance-wise augmentation or batch-size-1 streams) | [MEMO](#memo) · [TPT](#tpt) · [SAR](#sar) |
| [**Stability&nbsp;&&nbsp;Anti-Forgetting**](TOPICS.md#stability-anti-forgetting) | Addressing unreliable gradients, catastrophic forgetting, flat minima, or wild distribution shifts | [EATA](#eata) · [SAR](#sar) |
| [**VLM&nbsp;&&nbsp;Prompt**](TOPICS.md#vlm-prompt) | Adapting pretrained Vision-Language Models (such as CLIP) via test-time prompt tuning or caches | [TPT](#tpt) |
| [**Energy&nbsp;&&nbsp;Generative**](TOPICS.md#energy-generative) | Aligning test distributions through energy-based models (EBMs) or generative objectives | [TEA](#tea) |

### By Year

- **[`2024`](#year-2024)** · *1 paper* — [TEA](#tea) *(CVPR)*
- **[`2023`](#year-2023)** · *1 paper* — [SAR](#sar) *(ICLR Oral)*
- **[`2022`](#year-2022)** · *3 papers* — [EATA](#eata) *(ICML)* · [MEMO](#memo) *(NeurIPS)* · [TPT](#tpt) *(NeurIPS)*
- **[`2021`](#year-2021)** · *1 paper* — [Tent](#tent) *(ICLR Spotlight)*

---

## 📚 Papers by Year

<a id="year-2024"></a>

### 2024

<a id="tea"></a>
- ⭐ **TEA** · *TEA: Test-time Energy Adaptation* · **CVPR 2024** · [\[Paper\]](https://openaccess.thecvf.com/content/CVPR2024/html/Yuan_TEA_Test-time_Energy_Adaptation_CVPR_2024_paper.html) [\[arXiv\]](https://arxiv.org/abs/2311.14402) [\[Code\]](https://github.com/yuanyige/tea)
  <details>
  <summary>Details · <i>Energy-based model transformation &amp; test energy distribution alignment</i></summary>

  > **Authors:** Yige Yuan, Bingbing Xu, Liang Hou, Fei Sun, Huawei Shen, Xueqi Cheng *(Institute of Computing Technology, Chinese Academy of Sciences · University of Chinese Academy of Sciences · Kuaishou Technology)*
  >
  > **Topics:** `Online Stream` `Energy & Generative`
  >
  > Reframes test-time adaptation from discriminative confidence sharpening to an **Energy-Based Model (EBM)** distribution-alignment perspective. By reinterpreting logits as negative free energy and contrasting observed test samples against Langevin-dynamics samples drawn from the model distribution, **TEA** lowers test-data energy to improve both out-of-distribution generalization and calibration.

  </details>

<a id="year-2023"></a>

### 2023

<a id="sar"></a>
- ⭐ **SAR** · *Towards Stable Test-Time Adaptation in Dynamic Wild World* · **ICLR 2023 (Oral)** · [\[Paper\]](https://openreview.net/forum?id=g2YraF75Tj) [\[arXiv\]](https://arxiv.org/abs/2302.12400) [\[Code\]](https://github.com/mr-eggplant/SAR)
  <details>
  <summary>Details · <i>Sharpness-aware &amp; reliable entropy minimization under wild shifts</i></summary>

  > **Authors:** Shuaicheng Niu\*, Jiaxiang Wu\*, Yifan Zhang\*, Zhiquan Wen, Yaofo Chen, Peilin Zhao, Mingkui Tan† (\*equal contribution, †corresponding author) *(South China University of Technology · Tencent AI Lab · National University of Singapore · Pazhou Laboratory)*
  >
  > **Topics:** `Entropy Minimization` `Online Stream` `Single-Sample` `Stability & Anti-Forgetting`
  >
  > Systematically diagnoses why online TTA collapses under realistic wild test streams featuring mixed domain shifts, batch size 1, and online imbalanced label shifts, pinpointing BatchNorm instability and large-gradient noisy samples. **SAR** pairs batch-agnostic normalization (GroupNorm/LayerNorm) with reliable entropy filtering and Sharpness-Aware Minimization (SAM) on the entropy surface, plus a model-recovery scheme against collapse.

  </details>

<a id="year-2022"></a>

### 2022

<a id="eata"></a>
- ⭐ **EATA** · *Efficient Test-Time Model Adaptation without Forgetting* · **ICML 2022** · [\[Paper\]](https://proceedings.mlr.press/v162/niu22a.html) [\[arXiv\]](https://arxiv.org/abs/2204.02610) [\[Code\]](https://github.com/mr-eggplant/EATA)
  <details>
  <summary>Details · <i>Active reliable/non-redundant sample selection + Fisher anti-forgetting</i></summary>

  > **Authors:** Shuaicheng Niu\*, Jiaxiang Wu\*, Yifan Zhang\*, Yaofo Chen, Shijian Zheng, Peilin Zhao, Mingkui Tan† (\*equal contribution, †corresponding author) *(South China University of Technology · Tencent AI Lab · National University of Singapore · Pazhou Laboratory)*
  >
  > **Topics:** `Entropy Minimization` `Online Stream` `Stability & Anti-Forgetting`
  >
  > Addresses two practical bottlenecks in online entropy minimization: backward-pass latency on every sample and catastrophic forgetting on in-distribution data. **EATA** filters out high-entropy unreliable samples and redundant predictions before backpropagation, while adding an importance-weighted Fisher regularizer to preserve parameters critical to source-domain accuracy.

  </details>

<a id="memo"></a>
- ⭐ **MEMO** · *MEMO: Test Time Robustness via Adaptation and Augmentation* · **NeurIPS 2022** · [\[Paper\]](https://proceedings.neurips.cc/paper_files/paper/2022/hash/fc28053a08f59fccb48b11f2e31e81c7-Abstract-Conference.html) [\[arXiv\]](https://arxiv.org/abs/2110.09506) [\[Code\]](https://github.com/zhangmarvin/memo)
  <details>
  <summary>Details · <i>Single-sample marginal entropy minimization across augmented views</i></summary>

  > **Authors:** Marvin Zhang, Sergey Levine, Chelsea Finn *(UC Berkeley · Stanford University)*
  >
  > **Topics:** `Entropy Minimization` `Single-Sample`
  >
  > Removes the batch-stream assumption of online TTA so any pretrained probabilistic classifier can adapt to a **single test input** without persisting state across examples. Given one test point, **MEMO** generates multiple augmented views, minimizes the entropy of the marginal output distribution averaged over those views, and resets weights after prediction.

  </details>

<a id="tpt"></a>
- ⭐ **TPT** · *Test-Time Prompt Tuning for Zero-Shot Generalization in Vision-Language Models* · **NeurIPS 2022** · [\[Paper\]](https://proceedings.neurips.cc/paper_files/paper/2022/hash/5bf2b802e24106064dc547ae9283bb0c-Abstract-Conference.html) [\[arXiv\]](https://arxiv.org/abs/2209.07511) [\[Code\]](https://github.com/azshue/TPT) [\[Project\]](https://azshue.github.io/TPT/)
  <details>
  <summary>Details · <i>Single-sample prompt tuning for VLMs (CLIP) with confidence selection</i></summary>

  > **Authors:** Manli Shu, Weili Nie, De-An Huang, Zhiding Yu, Tom Goldstein, Anima Anandkumar†, Chaowei Xiao† (†equal advising) *(University of Maryland · NVIDIA · Caltech · Arizona State University)*
  >
  > **Topics:** `Entropy Minimization` `Single-Sample` `VLM & Prompt`
  >
  > Brings single-sample test-time adaptation to Vision-Language Models such as CLIP without labeled downstream training data. **TPT** tunes continuous text prompt vectors on the fly for each test image by filtering out noisy augmented views via confidence selection and minimizing marginal prediction entropy across the confident views.

  </details>

<a id="year-2021"></a>

### 2021

<a id="tent"></a>
- ⭐ **Tent** · *Tent: Fully Test-Time Adaptation by Entropy Minimization* · **ICLR 2021 (Spotlight)** · [\[Paper\]](https://openreview.net/forum?id=uXl3bZLkr3c) [\[arXiv\]](https://arxiv.org/abs/2006.10726) [\[Code\]](https://github.com/DequanWang/tent)
  <details>
  <summary>Details · <i>Online batch entropy minimization on BN affine parameters</i></summary>

  > **Authors:** Dequan Wang\*, Evan Shelhamer\*, Shaoteng Liu, Bruno Olshausen, Trevor Darrell (\*equal contribution) *(UC Berkeley · Adobe Research)*
  >
  > **Topics:** `Entropy Minimization` `Online Stream`
  >
  > Formulates the canonical **fully test-time adaptation** setting where a model adapts online using only unlabeled test batches and its own parameters, without modifying training or accessing source data. **Tent** re-estimates normalization statistics on each test batch and updates channel-wise affine scale and shift parameters by minimizing prediction Shannon entropy.

  </details>

---

## 🤝 Contributing & Updating

All paper records live in a single structured file: [`data/papers.yml`](data/papers.yml).
Run `python3 scripts/build.py` locally (or push directly to `main`) to automatically regenerate `README.md`, `TOPICS.md`, and the [interactive website](https://0917ray.github.io/Awesome-Test-Time-Adaptation/). See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## 📝 Citation

If this collection helps your research, please consider citing:

```bibtex
@misc{fang2026awesometta,
  title        = {Awesome Test-Time Adaptation},
  author       = {Changrui Fang},
  year         = {2026},
  howpublished = {\url{https://github.com/0917Ray/Awesome-Test-Time-Adaptation}}
}
```

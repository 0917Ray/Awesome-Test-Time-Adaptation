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

### 🗓️ By Year

| Year | Papers | Methods |
| --- | :---: | --- |
| [2024](#year-2024) | 1 | TEA |
| [2023](#year-2023) | 1 | SAR |
| [2022](#year-2022) | 3 | EATA, MEMO, TPT |
| [2021](#year-2021) | 1 | Tent |

### 🧩 By Topic

See [TOPICS.md](TOPICS.md) for the full topic-grouped index:

| Icon | Topic | Methods |
| --- | --- | --- |
| 📉 | [Entropy Minimization](TOPICS.md#entropy-minimization) | Tent, EATA, MEMO, TPT, SAR |
| 🔄 | [Online Stream](TOPICS.md#online-stream) | Tent, EATA, SAR, TEA |
| 🎯 | [Single-Sample](TOPICS.md#single-sample) | MEMO, TPT, SAR |
| 🛡️ | [Stability & Anti-Forgetting](TOPICS.md#stability-anti-forgetting) | EATA, SAR |
| 👁️ | [VLM & Prompt](TOPICS.md#vlm-prompt) | TPT |
| ⚡ | [Energy & Generative](TOPICS.md#energy-generative) | TEA |

---

## 📚 Papers by Year

<a id="year-2024"></a>

### 🗓️ 2024

<a id="tea"></a>
- ⭐ **TEA** - *TEA: Test-time Energy Adaptation*. **CVPR 2024**. `Online Stream` `Energy & Generative`
  [![arXiv](https://img.shields.io/badge/arXiv-2311.14402-b31b1b?logo=arxiv&logoColor=white)](https://arxiv.org/abs/2311.14402) [![CVF](https://img.shields.io/badge/Paper-CVPR-005a9c)](https://openaccess.thecvf.com/content/CVPR2024/html/Yuan_TEA_Test-time_Energy_Adaptation_CVPR_2024_paper.html) [![Code](https://img.shields.io/badge/Code-GitHub-181717?logo=github)](https://github.com/yuanyige/tea)
  - *Authors:* Yige Yuan, Bingbing Xu, Liang Hou, Fei Sun, Huawei Shen, Xueqi Cheng (Institute of Computing Technology, Chinese Academy of Sciences · University of Chinese Academy of Sciences · Kuaishou Technology)
  - Reframes test-time adaptation from discriminative confidence sharpening to an Energy-Based Model (EBM) distribution-alignment perspective. By reinterpreting logits as negative free energy and contrasting observed test samples against Langevin-dynamics samples drawn from the model distribution, TEA lowers test-data energy to improve both out-of-distribution generalization and calibration.

<a id="year-2023"></a>

### 🗓️ 2023

<a id="sar"></a>
- ⭐ **SAR** - *Towards Stable Test-Time Adaptation in Dynamic Wild World*. **ICLR 2023 (Oral)**. `Entropy Minimization` `Online Stream` `Single-Sample` `Stability & Anti-Forgetting`
  [![arXiv](https://img.shields.io/badge/arXiv-2302.12400-b31b1b?logo=arxiv&logoColor=white)](https://arxiv.org/abs/2302.12400) [![OpenReview](https://img.shields.io/badge/Paper-OpenReview-8c1b13)](https://openreview.net/forum?id=g2YraF75Tj) [![Code](https://img.shields.io/badge/Code-GitHub-181717?logo=github)](https://github.com/mr-eggplant/SAR)
  - *Authors:* Shuaicheng Niu*, Jiaxiang Wu*, Yifan Zhang*, Zhiquan Wen, Yaofo Chen, Peilin Zhao, Mingkui Tan† (*equal contribution, †corresponding author) (South China University of Technology · Tencent AI Lab · National University of Singapore · Pazhou Laboratory)
  - Systematically diagnoses why online TTA collapses under realistic wild test streams featuring mixed domain shifts, batch size 1, and online imbalanced label shifts, pinpointing BatchNorm instability and large-gradient noisy samples. SAR pairs batch-agnostic normalization (GroupNorm/LayerNorm) with reliable entropy filtering and Sharpness-Aware Minimization (SAM) on the entropy surface, plus a model-recovery scheme against collapse.

<a id="year-2022"></a>

### 🗓️ 2022

<a id="eata"></a>
- ⭐ **EATA** - *Efficient Test-Time Model Adaptation without Forgetting*. **ICML 2022**. `Entropy Minimization` `Online Stream` `Stability & Anti-Forgetting`
  [![arXiv](https://img.shields.io/badge/arXiv-2204.02610-b31b1b?logo=arxiv&logoColor=white)](https://arxiv.org/abs/2204.02610) [![PMLR](https://img.shields.io/badge/Paper-PMLR-0085ca)](https://proceedings.mlr.press/v162/niu22a.html) [![Code](https://img.shields.io/badge/Code-GitHub-181717?logo=github)](https://github.com/mr-eggplant/EATA)
  - *Authors:* Shuaicheng Niu*, Jiaxiang Wu*, Yifan Zhang*, Yaofo Chen, Shijian Zheng, Peilin Zhao, Mingkui Tan† (*equal contribution, †corresponding author) (South China University of Technology · Tencent AI Lab · National University of Singapore · Pazhou Laboratory)
  - Addresses two practical bottlenecks in online entropy minimization: backward-pass latency on every sample and catastrophic forgetting on in-distribution data. EATA filters out high-entropy unreliable samples and redundant predictions before backpropagation, while adding an importance-weighted Fisher regularizer to preserve parameters critical to source-domain accuracy.

<a id="memo"></a>
- ⭐ **MEMO** - *MEMO: Test Time Robustness via Adaptation and Augmentation*. **NeurIPS 2022**. `Entropy Minimization` `Single-Sample`
  [![arXiv](https://img.shields.io/badge/arXiv-2110.09506-b31b1b?logo=arxiv&logoColor=white)](https://arxiv.org/abs/2110.09506) [![NeurIPS](https://img.shields.io/badge/Paper-NeurIPS-652c8f)](https://proceedings.neurips.cc/paper_files/paper/2022/hash/fc28053a08f59fccb48b11f2e31e81c7-Abstract-Conference.html) [![Code](https://img.shields.io/badge/Code-GitHub-181717?logo=github)](https://github.com/zhangmarvin/memo)
  - *Authors:* Marvin Zhang, Sergey Levine, Chelsea Finn (UC Berkeley · Stanford University)
  - Removes the batch-stream assumption of online TTA so any pretrained probabilistic classifier can adapt to a single test input without persisting state across examples. Given one test point, MEMO generates multiple augmented views, minimizes the entropy of the marginal output distribution averaged over those views, and resets weights after prediction.

<a id="tpt"></a>
- ⭐ **TPT** - *Test-Time Prompt Tuning for Zero-Shot Generalization in Vision-Language Models*. **NeurIPS 2022**. `Entropy Minimization` `Single-Sample` `VLM & Prompt`
  [![arXiv](https://img.shields.io/badge/arXiv-2209.07511-b31b1b?logo=arxiv&logoColor=white)](https://arxiv.org/abs/2209.07511) [![NeurIPS](https://img.shields.io/badge/Paper-NeurIPS-652c8f)](https://proceedings.neurips.cc/paper_files/paper/2022/hash/5bf2b802e24106064dc547ae9283bb0c-Abstract-Conference.html) [![Code](https://img.shields.io/badge/Code-GitHub-181717?logo=github)](https://github.com/azshue/TPT) [![Project](https://img.shields.io/badge/Project-Website-0969da?logo=googlechrome&logoColor=white)](https://azshue.github.io/TPT/)
  - *Authors:* Manli Shu, Weili Nie, De-An Huang, Zhiding Yu, Tom Goldstein, Anima Anandkumar†, Chaowei Xiao† (†equal advising) (University of Maryland · NVIDIA · Caltech · Arizona State University)
  - Brings single-sample test-time adaptation to Vision-Language Models such as CLIP without labeled downstream training data. TPT tunes continuous text prompt vectors on the fly for each test image by filtering out noisy augmented views via confidence selection and minimizing marginal prediction entropy across the confident views.

<a id="year-2021"></a>

### 🗓️ 2021

<a id="tent"></a>
- ⭐ **Tent** - *Tent: Fully Test-Time Adaptation by Entropy Minimization*. **ICLR 2021 (Spotlight)**. `Entropy Minimization` `Online Stream`
  [![arXiv](https://img.shields.io/badge/arXiv-2006.10726-b31b1b?logo=arxiv&logoColor=white)](https://arxiv.org/abs/2006.10726) [![OpenReview](https://img.shields.io/badge/Paper-OpenReview-8c1b13)](https://openreview.net/forum?id=uXl3bZLkr3c) [![Code](https://img.shields.io/badge/Code-GitHub-181717?logo=github)](https://github.com/DequanWang/tent)
  - *Authors:* Dequan Wang*, Evan Shelhamer*, Shaoteng Liu, Bruno Olshausen, Trevor Darrell (*equal contribution) (UC Berkeley · Adobe Research)
  - Formulates the canonical fully test-time adaptation setting where a model adapts online using only unlabeled test batches and its own parameters, without modifying training or accessing source data. Tent re-estimates normalization statistics on each test batch and updates channel-wise affine scale and shift parameters by minimizing prediction Shannon entropy.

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

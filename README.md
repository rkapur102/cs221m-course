# CS 221M: Mechanistic Interpretability

Stanford University, Spring 2026

Course website: [https://cs221m.stanford.edu/](https://cs221m.stanford.edu/)

## Website

The course website is a SvelteKit site in `site/`. To run it locally:

```
cd site && npm install && npm run dev
```

Then open http://localhost:5173. Build the static site with `npm run build`.

## Companion videos

Self-hosted narrated companion videos for the course overview, Lectures 1–10, and both extra topics live in `materials/videos/` (1080p MP4s, WebVTT/SRT captions, chapter metadata, poster frames, and Markdown lesson guides) and open inline on the course website alongside the slides and notebooks.

These videos were created as study aids from the published course materials using original diagrams rendered with [Hyperframes](https://github.com/heygen-com/hyperframes) (with GSAP and FFmpeg) and synthetic narration generated locally with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (`af_heart`). They contain no classroom recordings. Everything is served directly from `materials/videos/` via the site's static build. If hosting the videos externally, host the entire `materials/videos/` directory (`.mp4`, `.vtt`, `.srt`, `.jpg`, `.md`, and `lessons.json`) under the URL prefix passed to `VITE_VIDEO_BASE` at build time, and configure CORS headers (e.g., `Access-Control-Allow-Origin` allowing the site origin, or `*`) on all responses—including MP4 videos, WebVTT captions, SRT transcripts, Markdown guides, and `lessons.json`—since the player fetches those files directly and uses `crossorigin="anonymous"` for cross-origin caption tracks.

## Syllabus

**Weeks 1-5**: core materials.

**Weeks 6-10**: guest speakers and project presentations.

| Week        | Date          | Lecture                                    | Notebook |
| ----------- | ------------- | ------------------------------------------ | -------- |
| **Week 1**  | Mon. March 30 | Introduction                               | — |
|             | Wed. April 1  | Review of language models                  | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/02_review_of_lms.ipynb) |
| **Week 2**  | Mon. April 6  | Behavioral analysis and input attribution  | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/03_behavioral_analysis.ipynb) |
|             | Wed. April 8  | Probes for decoding activations            | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/04_probes.ipynb) |
| **Week 3**  | Mon. April 13 | Causal methods for interpretability        | — |
|             | Wed. April 15 | Interventions for steering activations     | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/06_interventions.ipynb) |
| **Week 4**  | Mon. April 20 | Causal mediation analysis                  | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/07_causal_mediation_analysis.ipynb) |
|             | Wed. April 22 | Theory of causal abstraction               | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/08_causal_abstraction_i.ipynb) |
| **Week 5**  | Mon. April 27 | Designing counterfactuals                  | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/09_counterfactual_design.ipynb) |
|             | Wed. April 29 | Automated causal interpretability          | (i) Abstraction Under Translation [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/10_causal_abstraction_ii.ipynb) (ii) Localizing and Disentangling High-Level Concepts, read-only [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/10_automated_causal_interpretability.ipynb) |
| **Week 6**  | Mon. May 4    | Guest lecture: Chris Potts                 | — |
|             | Wed. May 6    | Guest lecture: Jack Merullo                | — |
| **Week 7**  | Mon. May 11   | Guest lecture: David Bau                   | — |
|             | Wed. May 13   | Mid-project check-in                       | — |
| **Week 8**  | Mon. May 18   | Guest lecture: Neel Nanda                  | — |
|             | Wed. May 20   | Guest lecture: Jing Huang                  | — |
| **Week 9**  | Mon. May 25   | No lecture (Memorial Day)                  | — |
|             | Wed. May 27   | Guest lecture: Jack Lindsey                | — |
| **Week 10** | Mon. June 1   | Guest lecture: Naomi Saphra                | — |
|             | Wed. June 3   | Project presentations                      | — |

## Extra notebooks

| | Topic | Notebook |
| --- | --- | --- |
| **Extra** | Pragmatic inference and Rational Speech Acts | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/extra_rsa_pragmatics.ipynb) |
| **Extra** | Sparse autoencoders | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/rkapur102/cs221m-course/blob/main/extra_sparse_autoencoders.ipynb) |

## Learning goals

#### 1. Introduction
 - Overview of course 
 - No notebook for this lecture; see the [slides](materials/01_slides.pdf)

#### 2. Review of language models
 - Reviewing fundamentals of language models with an eye towards understanding their components
 - Autoregressive modeling - activations can only be affected by previous tokens
 - Residual stream, attention (moving information between tokens), and MLP (processing/recalling information)

#### 3. Behavioral analysis and input attribution
 - Minimal pairs for understanding model behavior
 - Input attribution - integrated gradients

#### 4. Probes for decoding activations
 - Survey probing methods: logit lens (pre-initialized probe), PCA (unsupervised), and supervised linear probes
 - Introduction to constructing interventions from probes (steering vectors)

#### 5. Causal methods for interpretability
 - No notebook for this lecture; see the [slides](materials/05_slides.pdf)

#### 6. Interventions for steering activations
 - Survey different types of interventions and their respective goals
 - Iterative nullspace projection for erasing information
 - Interchange interventions for localizing representations
 - Representation fine-tuning for controlling model behavior

#### 7. Causal mediation analysis
 - Interchange interventions on minimal pairs for tracing information flow
 - Intervening on residual stream, individual attention heads
 - Tracing information flow in factual recall, reference resolution

#### 8. Theory of causal abstraction
 - Theory of constructive abstraction
 - Example constructive abstraction in hierarchical equality task

#### 9. Designing counterfactuals
 - Guidelines for designing counterfactuals to target specific causal variables
 - Pointer-value mechanism in MCQA
 - Entity binding and distinguishing competing causal models

#### 10. Automated causal interpretability
 - Introduction to distributed alignment search
 - Disentangling entity and relation in RAVEL
 - Theory of abstraction under translation
 - Walkthrough example of DAS on hierarchical equality
 - Notebook (ii) is read-only: its figures came from training scripts that are not yet public, so read its code alongside the saved outputs

#### Extra. Pragmatic inference and Rational Speech Acts
 - The Rational Speech Act model of pragmatic inference (literal listener, pragmatic speaker, pragmatic listener)
 - Testing whether language models behave like pragmatic listeners
 - Interchange interventions for targeting each step of the inference separately

#### Extra. Sparse autoencoders
 - Interpreting model components (MLP neurons, learned SAE features) through their activating examples and logit effects
 - The superposition hypothesis as one explanation for polysemantic MLP neurons
 - Training a sparse autoencoder to find more monosemantic features
 - Testing SAE features causally by steering with them, and finding pretrained SAEs for larger models (Neuronpedia and SAELens)

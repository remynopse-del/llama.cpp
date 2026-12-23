# Darkest Planet — Kaggle browser deployment

This branch contains an Android-friendly Kaggle notebook for running DavidAU's
L3-DARKEST-PLANET-Seven-Rings-Of-DOOM-16.5B GGUF model with llama.cpp and a
password-protected browser chat page.

## Direct links

- [Open the notebook on GitHub](https://github.com/remynopse-del/llama.cpp/blob/kaggle-darkest-planet/notebooks/Darkest_Planet_Kaggle.ipynb)
- [Download the notebook file](https://raw.githubusercontent.com/remynopse-del/llama.cpp/kaggle-darkest-planet/notebooks/Darkest_Planet_Kaggle.ipynb)
- [Open Kaggle Notebooks](https://www.kaggle.com/code)
- [Create a blank Kaggle notebook](https://www.kaggle.com/code/new)
- [Model files on Hugging Face](https://huggingface.co/DavidAU/L3-DARKEST-PLANET-Seven-Rings-Of-DOOM-16.5B-GGUF)
- [llama.cpp inference engine](https://github.com/ggml-org/llama.cpp)
- [Kaggle GGUF launcher source](https://github.com/CoreCoderX/kaggle-gguf-server)

## Android setup

1. Open Kaggle Notebooks in Chrome and sign in.
2. Open the notebook link above on GitHub. Download the raw `.ipynb` file if the import flow does not accept the GitHub URL.
3. In Kaggle, create a notebook and use **File → Import Notebook** (or the upload/import option shown in your Kaggle UI) to import the downloaded file.
4. Open the notebook's **Settings** and enable **Internet**.
5. Under **Accelerator**, select a GPU option that Kaggle actually offers to your account. **T4 x2 is preferred when available; do not assume it will be offered.**
6. Run the cells from top to bottom. Keep the notebook session open while using the chat.
7. Open the temporary HTTPS link printed by the last cell. Sign in with the temporary username and password printed in the same output.

No local terminal, Kaggle API key, Hugging Face token, Oracle account, or paid hosting plan is required.

## Automatic hardware handling

The notebook detects how many GPUs Kaggle assigned:
- **Two or more GPUs:** prefers Q4_K_M, then Q3_K_S, then Q2_K.
- **One GPU:** prefers Q2_K, then Q3_K_S, then IQ4_XS, patches the launcher to use a one-GPU split, and disables Flash Attention for compatibility with older cards such as P100.

The first download can be several gigabytes. If model loading runs out of memory, restart the notebook session and reduce `CONTEXT_SIZE` from `4096` to `2048` in the first code cell. If it still fails, the available GPU may not have enough memory for this model.

## Important limits and safety

- Kaggle GPU availability and weekly quota vary; sessions are temporary and may queue. Check Kaggle's current accelerator and quota indicators before starting.
- The model is downloaded into the temporary Kaggle session and may need to be downloaded again after a reset.
- The Cloudflare quick-tunnel URL and chat password are temporary. Keep both private.
- **Do not publish or share notebook outputs containing the live password.** Save the notebook code, not the live credentials.
- The notebook tunnels only the password-protected Gradio interface; it does not intentionally expose the raw llama.cpp API port.
- Stop the Kaggle session when finished to avoid wasting GPU quota.

## Why inference runs on Kaggle, not a Hugging Face Space

Hugging Face's current free plan allows Static Spaces, while normal Gradio and
Docker Spaces require a paid plan. Free ZeroGPU Spaces are available only to
eligible personal accounts and are limited to the Gradio SDK with a
PyTorch-oriented execution model. That is not a verified drop-in host for this
llama.cpp GGUF server, so this deployment uses Kaggle for inference and
Hugging Face only as the public model-file source.

- https://huggingface.co/docs/hub/spaces-overview
- https://huggingface.co/docs/hub/spaces-zerogpu

## Sources

- https://www.kaggle.com/docs/notebooks
- https://www.kaggle.com/docs/efficient-gpu-usage
- https://github.com/CoreCoderX/kaggle-gguf-server
- https://github.com/ggml-org/llama.cpp
- https://huggingface.co/DavidAU/L3-DARKEST-PLANET-Seven-Rings-Of-DOOM-16.5B-GGUF

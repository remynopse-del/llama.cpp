# Darkest Planet — Kaggle browser deployment

This branch adds an Android-friendly Kaggle notebook for running DavidAU's
L3-DARKEST-PLANET-Seven-Rings-Of-DOOM-16.5B GGUF model with llama.cpp and a
password-protected browser chat page.

## Run it from Android

1. Open https://www.kaggle.com/code in Chrome and sign in.
2. Create a new notebook.
3. Set Accelerator to GPU T4 x2 if available and turn Internet On.
4. Open this branch's `notebooks/Darkest_Planet_Kaggle.ipynb` on GitHub.
5. Use Kaggle's notebook import/copy workflow (or download the notebook from
   GitHub and upload it to Kaggle), then run the cells in order.
6. Open the HTTPS URL printed by the last cell and sign in using the temporary
   username/password printed by the notebook.

No local CLI, Kaggle API key, Hugging Face token, or Oracle account is required.
The notebook keeps the llama.cpp API key private and tunnels only the
password-protected Gradio UI, not the raw model API port.

## Model selection

The notebook checks the public Hugging Face model repository at runtime and
prefers Q4_K_M, then Q3_K_S, then Q2_K. It uses a conservative 4096-token
context initially. Lower the quant or context if the Kaggle GPU allocation
cannot load it.

## Limits

Kaggle sessions are temporary and quota-limited. The model may need to be
downloaded again in a fresh session. A Cloudflare quick-tunnel URL and login
password are temporary; keep them private and stop the notebook session when
finished.

## Sources

- https://github.com/CoreCoderX/kaggle-gguf-server
- https://github.com/ggml-org/llama.cpp
- https://huggingface.co/DavidAU/L3-DARKEST-PLANET-Seven-Rings-Of-DOOM-16.5B-GGUF

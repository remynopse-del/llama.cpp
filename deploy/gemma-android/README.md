# Gemma Android chat (Kaggle GPU)

This adds a separate deployment kit to the existing llama.cpp fork. It does not modify llama.cpp source files.

## What it does
- Builds llama-server with CUDA in a Kaggle Notebook from this repository.
- Downloads the Q4_K_M GGUF from the verified Hugging Face bucket.
- Runs a small Node.js mobile chat gateway in front of llama.cpp.
- Opens a temporary Cloudflare Quick Tunnel so the Android browser can reach the chat page.
- Protects chat requests with a one-session password printed by the notebook.

## Important limits
Kaggle GPU sessions are temporary and quota-limited. The phone chat link works only while the notebook session and tunnel remain active. Do not use this as a permanent public hosting service. Stop the Kaggle session when finished. GPU availability varies.

## Model source
The matching public bucket currently verified is:
hardcoremoore/gemma-4-E4B-it-ultra-uncensored-heretic-GGUF-bucket

The supplied owner string Scofox2-1 could not be verified. The notebook therefore defaults to the matching bucket above; confirm the owner/model identity before running if you intended a different upload.

Selected file:
gemma-4-E4B-it-ultra-uncensored-heretic-Q4_K_M.gguf (about 5.34 GB).

## Start
1. Open the notebook: notebooks/gemma_android_kaggle.ipynb.
2. In Kaggle, create a new notebook and import/upload this .ipynb file from GitHub (or download it first).
3. Set Internet = On and Accelerator = GPU.
4. Run the cells from top to bottom.
5. Open the generated trycloudflare.com link on Android and enter the one-session password printed by the notebook.

The notebook downloads/builds the runtime on each fresh Kaggle session. The GGUF is not committed to GitHub.

### CUDA build compatibility
The Kaggle build enables `GGML_CUDA_NO_VMM=ON`. This avoids a CMake configuration failure seen on some Kaggle images where `ggml-cuda` references `CUDA::cuda_driver` but CMake has not discovered that imported driver target. CUDA GPU compute remains enabled; llama.cpp's CUDA virtual-memory-management path is disabled for this deployment. The notebook also removes an incomplete CMake build directory before configuring again.

This mobile gateway currently provides **text chat only**. The source bucket also contains a multimodal projector, but this deployment does not download or configure it for image/audio input.

## Security
The quick tunnel URL is publicly reachable while active. Keep the generated password private, do not share the link, and stop the notebook when finished. Do not put Hugging Face or GitHub tokens into notebook source code.

## Automated Kaggle deployment (GitHub Actions)

The repository now includes `.github/workflows/kaggle-gemma-deploy.yml`. It can submit this notebook to your Kaggle account, request the T4 GPU and internet access, and monitor the Kaggle run.

### One-time account setup

1. In Kaggle, open [API settings](https://www.kaggle.com/settings/api) and generate an API token.
2. In GitHub, open [repository Actions secrets](https://github.com/remynopse-del/llama.cpp/settings/secrets/actions).
3. Add these two **repository secrets**:
   - `KAGGLE_API_TOKEN`: the API token generated in Kaggle. Never commit it or paste it into chat.
   - `KAGGLE_USERNAME`: your Kaggle account username/handle (not your email address).
4. Open [GitHub Actions](https://github.com/remynopse-del/llama.cpp/actions), select **Deploy Gemma Android chat to Kaggle**, and choose **Run workflow** on branch `gemma-android-deploy`.

After setup, pushing a change to the deployment notebook on this branch also triggers the workflow. The workflow uses a private Kaggle notebook. It deliberately does not copy the temporary chat password into GitHub logs or artifacts because this GitHub repository is public.

When the workflow reports that the notebook run has completed, open the private Kaggle notebook and inspect its final cell output for the temporary Android chat URL and one-session password. Keep the Kaggle session open while using the phone link. The URL/password are temporary and are not published by GitHub Actions.

### What the automation can and cannot do

- GitHub Actions can upload/update the Kaggle notebook, start a GPU run, and poll the run status.
- Before uploading, the workflow authenticates to Kaggle and prints your current weekly GPU/TPU quota so you can see whether a run is likely to fit the remaining allowance.
- Kaggle's API token and username must be added by you once in GitHub repository secrets; this repository integration cannot create or read those secrets.
- The GitHub workflow cannot guarantee GPU availability or bypass Kaggle's free quota/session limits.
- The notebook's temporary Cloudflare tunnel is not permanent hosting. The private Kaggle notebook remains the place to retrieve the live link and password.


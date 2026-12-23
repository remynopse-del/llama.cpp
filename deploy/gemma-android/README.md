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

## Kaggle-native research and automation

The notebook now installs the open-source [Crawl4AI](https://github.com/unclecode/crawl4ai) package inside Kaggle (pinned to 0.9.6) and crawls the official Crawl4AI, llama.cpp, Kaggle CLI/notebook, and Cloudflare tunnel documentation before building the model. This uses the self-hosted Python library; it does not require Crawl4AI Cloud or a Crawl4AI API key. Markdown results and a manifest are saved under `/kaggle/working/crawl4ai-research`.

Optional GitHub report sync:
1. In Kaggle, open **Add-ons → Secrets** for this notebook.
2. Add a secret named `GITHUB_TOKEN` containing a fine-grained GitHub token with **Contents: Read and write** access to `remynopse-del/llama.cpp`.
3. The notebook will publish a small Crawl4AI run report to `deploy/gemma-android/reports/crawl4ai-latest.md` on branch `gemma-android-deploy`. The token is read from Kaggle Secrets and is never printed or written into notebook source. Without this secret, research remains in `/kaggle/working`.

The Kaggle notebook is the execution environment for crawling, compiling, model download, inference server, gateway, tunnel, and health checks. The one-time account authorization and starting of the Kaggle session still require access to your Kaggle account; Kaggle does not let an outside assistant silently enter your account or bypass its GPU limits.

## Start
1. Publish the notebook to your Kaggle account using the GitHub Actions workflow below, or import the `.ipynb` file manually.
2. Open the private notebook in the Kaggle editor and click **Edit** if it opens in viewer mode.
3. In notebook settings, set Internet = On and Accelerator = GPU.
4. Use **Run All** in the interactive editor. Do not use **Save & Run All** for the live chat server.
5. The final cell stays running to keep llama-server and the Cloudflare tunnel alive. Open the generated trycloudflare.com link on Android and enter the one-session password printed by the notebook.
6. When finished, interrupt the final cell / stop the interactive session to release GPU resources.

The notebook downloads/builds the runtime on each fresh Kaggle session. The GGUF is not committed to GitHub.

### CUDA build compatibility
The Kaggle build enables `GGML_CUDA_NO_VMM=ON`. This avoids a CMake configuration failure seen on some Kaggle images where `ggml-cuda` references `CUDA::cuda_driver` but CMake has not discovered that imported driver target. CUDA GPU compute remains enabled; llama.cpp's CUDA virtual-memory-management path is disabled for this deployment. The notebook also removes an incomplete CMake build directory before configuring again.

This mobile gateway currently provides **text chat only**. The source bucket also contains a multimodal projector, but this deployment does not download or configure it for image/audio input.

## Security
The quick tunnel URL is publicly reachable while active. Keep the generated password private, do not share the link, and stop the notebook when finished. Do not put Hugging Face or GitHub tokens into notebook source code.

## Automated Kaggle deployment (GitHub Actions)

The repository now includes `.github/workflows/kaggle-gemma-deploy.yml`. It validates the notebook, checks Kaggle authentication and displays your remaining GPU quota, then uploads the notebook as a private Kaggle notebook **without starting a batch GPU run**.

### One-time account setup

1. In Kaggle, open [API settings](https://www.kaggle.com/settings/api) and generate an API token.
2. In GitHub, open [repository Actions secrets](https://github.com/remynopse-del/llama.cpp/settings/secrets/actions).
3. Add these two **repository secrets**:
   - `KAGGLE_API_TOKEN`: the API token generated in Kaggle. Never commit it or paste it into chat.
   - `KAGGLE_USERNAME`: your Kaggle account username/handle (not your email address).
4. After saving both secrets, tell me. I can trigger the automatic publish by making a small update to the deployment notebook; you can then watch it in [GitHub Actions](https://github.com/remynopse-del/llama.cpp/actions).

After setup, pushing a change to the deployment notebook on this branch also triggers the workflow. The workflow creates/updates a private Kaggle notebook and does not start a GPU job. Once it succeeds, open the Kaggle notebook link from the GitHub Actions summary, enter the interactive editor, and run the cells. The notebook uses IPython's documented background-shell mode for the server processes, then keeps the interactive cell active. It prints the temporary Android chat URL and one-session password when the tunnel is ready.

### What the automation can and cannot do

- GitHub Actions can validate and upload/update the Kaggle notebook. It does not launch the live GPU session; you start that in Kaggle's interactive editor.
- Before uploading, the workflow authenticates to Kaggle and prints your current weekly GPU/TPU quota. Publishing the notebook does not consume GPU runtime.
- Kaggle's API token and username must be added by you once in GitHub repository secrets; this repository integration cannot create or read those secrets.
- The GitHub workflow cannot guarantee GPU availability or bypass Kaggle's free quota/session limits.
- Kaggle's public API supports saving/running notebook versions, but that batch execution is not a persistent interactive server session. The live chat requires an interactive Kaggle editor session. The final cell intentionally stays active; this uses GPU quota until you interrupt it. Kaggle documents up to 12 hours for a GPU notebook session. The temporary Cloudflare tunnel is not permanent hosting.


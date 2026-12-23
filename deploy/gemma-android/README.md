# Gemma Android chat (Kaggle GPU)

This adds a separate deployment kit to the existing llama.cpp fork. It does not modify llama.cpp source files.

## What it does
- Builds llama-server with CUDA in a Kaggle Notebook from this repository.
- Downloads the Q4_K_M GGUF from the verified Hugging Face bucket.
- Runs a small Node.js mobile chat gateway in front of llama.cpp.
- Opens a temporary Cloudflare Quick Tunnel so the Android browser can reach the chat page.
- Protects chat requests with a password stored in a private Kaggle runtime-secrets dataset.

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
1. Add `GITHUB_SYNC_TOKEN` as a GitHub Actions secret, using a fine-grained token with **Contents: Read and write** access to `remynopse-del/llama.cpp`.
2. The launch workflow includes it in the private Kaggle runtime-secrets dataset. The notebook can then publish a small Crawl4AI run report to `deploy/gemma-android/reports/crawl4ai-latest.md` on branch `gemma-android-deploy`. The token is never printed or written into notebook source. Without this optional secret, research remains in `/kaggle/working`.

The Kaggle notebook is the execution environment for crawling, compiling, model download, inference server, gateway, tunnel, and health checks. GitHub Actions acts only as the authenticated trigger and log watcher; all crawling, compilation, model inference, and serving run on Kaggle. The Kaggle API supports launching notebook versions and streaming their live logs. The notebook's final cell intentionally remains active, so the batch run can serve the temporary chat while Kaggle's GPU runtime is active.

## Start
1. Add the GitHub Actions secrets described below and publish the notebook once.
2. Run the workflow manually with `launch_server=true`.
3. The workflow creates/updates a private Kaggle secrets dataset, attaches it to the notebook, launches a GPU batch run, and watches live Kaggle logs for the Cloudflare URL.
4. Open the URL from the GitHub Actions run summary on Android and enter the value you set in the `CHAT_PASSWORD` secret.
5. When finished, stop the Kaggle run from your Kaggle notebook page to release GPU resources. If left running, it will stop at Kaggle's runtime limit.

The notebook downloads/builds the runtime on each fresh Kaggle run. The GGUF is not committed to GitHub. For a manual editor run, attach the same private runtime-secrets dataset as an input before executing the cells.

### CUDA build compatibility
The Kaggle build enables `GGML_CUDA_NO_VMM=ON`. This avoids a CMake configuration failure seen on some Kaggle images where `ggml-cuda` references `CUDA::cuda_driver` but CMake has not discovered that imported driver target. CUDA GPU compute remains enabled; llama.cpp's CUDA virtual-memory-management path is disabled for this deployment. The notebook also removes an incomplete CMake build directory before configuring again.

This mobile gateway currently provides **text chat only**. The source bucket also contains a multimodal projector, but this deployment does not download or configure it for image/audio input.

## Security
The quick tunnel URL is publicly reachable while active. Keep the password private, do not share the link, and stop the notebook when finished. Do not put Hugging Face or GitHub tokens into notebook source code.

## Automated Kaggle deployment (GitHub Actions)

The repository includes `.github/workflows/kaggle-gemma-deploy.yml`. A normal push validates the notebook and publishes it privately without consuming GPU quota. A manual workflow run with `launch_server=true` (or a commit to `deploy/gemma-android/LAUNCH_SERVER`) creates a private runtime-secrets dataset, launches the notebook on a Kaggle T4 GPU, follows live Kaggle logs, and captures the temporary Android URL.

### One-time setup

In GitHub, open [repository Actions secrets](https://github.com/remynopse-del/llama.cpp/settings/secrets/actions) and add:

- `KAGGLE_API_TOKEN`: create this at [Kaggle API settings](https://www.kaggle.com/settings/api). Never paste it into chat.
- `KAGGLE_USERNAME`: your Kaggle username/handle, not your email.
- `CHAT_PASSWORD`: choose a strong password of at least 16 characters. Keep it private; it is not printed in logs.
- Optional `GITHUB_SYNC_TOKEN`: a fine-grained GitHub token with Contents read/write access to this repository, if you want Kaggle to push Crawl4AI run reports back to the deployment branch.

The workflow packages the chat password (and optional GitHub sync token) into a **private Kaggle dataset**. Kaggle datasets are private by default unless explicitly published with the `--public` flag; this workflow does not use that flag. The dataset is attached to the private notebook as an input. This is necessary because Kaggle's CLI cannot attach Kaggle Secrets to a notebook pushed through the API; secrets added interactively do not automatically carry into API-triggered batch runs. <https://github.com/Kaggle/kaggle-cli/blob/main/docs/kernels.md>

### Launch

1. After saving the three required GitHub secrets, open [GitHub Actions](https://github.com/remynopse-del/llama.cpp/actions/workflows/kaggle-gemma-deploy.yml).
2. Either choose **Run workflow**, select branch `gemma-android-deploy`, set `launch_server` to **true**, and run it, or tell me once the secrets are saved and I can trigger the launch by committing the launch marker file.
3. The workflow checks Kaggle GPU quota, updates the private secrets dataset, starts the Kaggle GPU run, and waits for the live Cloudflare URL.
4. Open the URL from the completed workflow summary on your Android phone. Enter the password you saved as `CHAT_PASSWORD`.
5. Stop the Kaggle notebook run when finished. The chat URL is temporary and cannot survive the Kaggle job ending.

### Runtime limits and security

- Kaggle documents up to 12 hours for a GPU notebook run. The workflow requests a 12-hour timeout; actual GPU availability and quota are controlled by Kaggle.
- The GitHub Actions job only waits for the URL (up to 90 minutes). The Kaggle GPU run continues independently after the URL is captured.
- The password is stored in a private Kaggle dataset and is never printed in notebook or GitHub Actions logs.
- The notebook is private. The temporary Cloudflare URL is publicly routable, but the mobile gateway requires the password.
- The private secrets dataset must never be made public. Rotate `CHAT_PASSWORD` in GitHub Actions secrets and rerun the workflow to rotate the Kaggle dataset version.
- GitHub Actions does not provide the GPU. Kaggle performs Crawl4AI research, llama.cpp compilation, model download, inference, and web serving.


## Policy-compliant Cloudflare alternative

Kaggle's current guidance does not permit using its no-cost compute to host LLM endpoints or general-purpose services. Do not use the Kaggle notebook workflow as an ongoing chat server. A separate Cloudflare Workers + Workers AI implementation is available in [cloudflare/](cloudflare/README.md). It provides a password-protected Android chat page and managed Gemma 4 inference; it does not load the local GGUF file. See the Cloudflare guide for the free-tier limits and deployment steps.

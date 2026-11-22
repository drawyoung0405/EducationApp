---
name: deploy-to-netlify
description: Publish a local static site or frontend build to Netlify, create a deploy preview, or update an existing Netlify site when the user requests deployment.
---

# Deploy to Netlify

Use the project folder the user identifies. Determine the intended destination and whether the user wants a preview, a new public site, or an update to an existing public URL. A request for instructions alone calls for an explanation.

## Prepare the site

Inspect the entry point, relative asset paths, and any Netlify configuration. For a standalone browser app, stage the HTML, referenced scripts, styles, data, images, and required license files in a temporary folder with index.html at its root. For a built frontend, use the project's build command and configured publish directory. Keep credentials, local configuration secrets, repository metadata, and private user data out of the upload. Apps that depend on server functions or server-side rendering need their framework's Netlify build workflow.

## Deploy

Use the project's Netlify CLI or an installed CLI. When neither is available, use npm exec --yes --package=netlify-cli -- netlify to run the CLI without adding an app dependency. Check netlify deploy --help for supported flags. Supply the actual, quoted publish directory and site ID in the examples below.

- **Existing site.** Resolve the site ID from the project link or the user's chosen site and check the target with netlify status. For a ready-built site's production update, use the following command. For a draft deploy on that site, omit --prod and return the draft URL.

  ```sh
  netlify deploy --site "<site-id>" --dir "<publish-directory>" --no-build --prod --json
  ```

- **New site in an account.** Use the signed-in user's intended team and create a site with the CLI's supported site creation flow. Deploy the prepared folder to that site ID. Honor free-only requests and keep paid plan changes outside the deployment.
- **New, temporary public link.** When an account session is unavailable and a claimable site fits the request, run the following from an unlinked staging directory. An existing site's update requires access to that site. A fresh anonymous site creates a different URL.

  ```sh
  netlify deploy --allow-anonymous --created-via cli --dir "." --no-build --json
  ```

  Capture the response privately. Give the owner the claim link and the current claim deadline, separately from the public learner or visitor link. Keep claim tokens out of source files, public messages, and shared logs. Ownership remains pending until the user claims the site.

## Verify and report

Open the returned HTTPS URL as a visitor, verify the expected page and at least one app-specific asset or interaction, and check visibility if the page asks for a login. A successful HTTP status alone can also describe a login or fallback page. Report the verified public or preview URL and any pending owner action. If a deploy times out after upload, inspect its status before retrying so a retry does not create a second site.

Consult the [Netlify deployment guide](https://docs.netlify.com/deploy/create-deploys/) for current authentication, visibility, and claim behavior.

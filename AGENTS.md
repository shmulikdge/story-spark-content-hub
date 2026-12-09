<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Maintain `fetch-aliexpress-product` as the existing AliExpress Edge Function; its handler owns signing, credentials, and provider calls so no secrets reach client bundles.
- Public AliExpress query/detail actions return product DTOs only; the default import action verifies the session and database admin role in the handler.
- Keep saved catalog products separate from live affiliate search results; provider results use `ae-<product-id>` detail paths and never invent catalog taxonomy or overwrite saved products.
- Product color/shape/material filtering combines explicit text rules, manual admin edits and admin-triggered AI image analysis; AI calls run only in the existing server function and never on page load.

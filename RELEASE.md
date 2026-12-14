# Release checks

1. Test the exact main revision with contract, browser and offline package tests. Confirm the deployed Pages version marker and test the gallery and standalone routes.
2. Resolve any open issues/PRs and check exact CodeQL, Dependabot, secret and malware results. The release workflow also checks the candidate SHA and public Pages marker.
3. Dispatch the verified GitHub Release workflow; confirm the tag, checksums, four package archives and source ZIP. Never reuse or overwrite an existing tag.
4. Dispatch GitHub Packages with that new validated tag and verify authenticated installs of all four exact versions. Public npm remains owner-managed; don't conflate registry or CDN status.

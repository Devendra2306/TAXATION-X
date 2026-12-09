# TAXVA launch plan

The proposed first release is an individual income-tax preparation preview. Start with the Form 16 review and old-versus-new regime comparison for the assessment years TAXVA verifies. Keep official filing, paid filing plans, and the RFQ expansion visible as “Launching soon” until their release requirements are met. The repository does not establish a public launch date.

## What exists today

| Area | Repository status | Proposed release scope |
| --- | --- | --- |
| Public site and calculators | Next.js landing pages and income tax, advance tax, HRA, SIP, and NPS calculators | Verify the calculators and publish the reviewed tools. Treat the existing advance tax calculator as an estimator while the broader planning workflow is developed. |
| Individual return preparation | FastAPI and Next.js support login, Form 16 upload, data review, tax computation, and regime comparison | Start with eligible salaried use cases. Verify the round trip from upload to review and confirm the user can correct extracted values. |
| Government data and filing | PAN integration code and demo-capable OTP, prefill, submission, e-verification, and status flows exist. The checked-in defaults leave the live filing routes unset. | Keep government prefill, live submission, and e-verification in staging until provider and production checks pass. |
| Offline export | The export code exists. The official schema manifest is empty and the repository includes a demo-only schema. | Verify an official schema and portal acceptance for each advertised year before offering a portal-ready download. |
| Payments and expert assistance | Server-priced PayU checkout records the plan and assessment year. Filing and export require a matching live filing-plan payment. | Reconcile older transactions against PayU before granting filing access. Keep commercial plans in preview until eligibility, support, and live payment verification are ready. |
| AI assistant and refund view | Chat integration and a refund timeline UI exist. | Verify assistant behavior and data handling. Publish refund status only when it reflects a verified source and clearly identifies estimates. |

The release assessment follows current code and configuration. The RFQ describes the commercial scope, including features whose production readiness still needs evidence. [RFQ specification](../RFQ_PROJECT_SCOPE_AND_HANDOVER_SPECIFICATION.md) · [Filing endpoint audit](SANDBOX_ENDPOINTS.md) · [Official schema manifest](../backend/app/schemas/itd/SOURCES.json)

## Release sequence

1. **Set clear entry points.** Update the homepage and public plan pages to distinguish preparation tools from upcoming services. Before a public preview, align authenticated navigation and dashboard copy with the same scope. Route users from sign-in to preparation and stop the preview flow at the reviewed estimate. Gate checkout, official export, prefill, submission, and e-verification at their normal entry points while retaining staging access.
2. **Verify preparation with sample data.** Test email and Google sign-in, single Form 16 upload, editable parsed fields, assessment-year selection, expected old and new regime results, and unsupported income cases. Use approved fixtures across desktop and mobile. Check invalid PDFs, failed parsing, retries, and expired sessions. Verify calculator assumptions and AI behavior for the advertised scope.
3. **Prepare the production environment.** Choose the hosting setup and use persistent PostgreSQL. Confirm migration, backup restore, environment and secret handling, HTTPS and allowed origins, worker dependencies, and service monitoring. Review PAN and document access, retention, deletion, and privacy disclosures before accepting real documents. Run the PostgreSQL concurrency suite against a dedicated test database.
4. **Enable paid or official filing by capability.** Confirm provider access and payload contracts in staging and validate the official ITR-1 schema for the intended assessment year. Verify accepted downloads before enabling offline export. For direct filing, verify submission, acknowledgement, recovery from ambiguous responses, e-verification, and status reconciliation. For paid plans, verify server-side eligibility, pricing, payment callbacks, failure handling, refunds, and the support process before opening checkout.

The preview is ready when the supported preparation flow passes end to end with sample data, unavailable actions are gated, and the production environment and data handling checks pass. Official filing and checkout each require their own end-to-end verification before release.

## Payment and database cutover

- Rotate the exposed PayU merchant credentials and OAuth client secret before enabling live checkout. Update `PAYU_KEY`, `PAYU_SALT`, and any affected OAuth integration secrets. Check unsettled orders before activating the replacement salt, then verify a PayU checkout and callback. [PayU merchant credential instructions](https://docs.payu.in/docs/generate-merchant-key-and-salt-on-payu-dashboard)
- The Render Blueprint provisions paid Postgres and provides its internal connection string to the API. Back up any existing SQLite data and verify its migration to Postgres before switching an existing deployment. A new database starts empty. [Render Blueprint reference](https://render.com/docs/blueprint-spec)
- Review legacy payment rows against PayU settlement records before assigning filing access. The old rows have no server-confirmed plan or assessment year.

## Expansion roadmap

| Proposed order | Workstream | Scope |
| --- | --- | --- |
| First | Individual filing coverage | Multi-employer Form 16 aggregation, broker statement imports and capital gains, then broader individual, international, and crypto coverage. |
| Next | Business and compliance | Professional and business returns for ITR-3/4/5/6, GST imports and reconciliation followed by GST returns, e-invoicing and e-way bills, and TDS/TCS returns and certificate workflows. |
| Next | Planning and operations | Advance tax installment and interest planning, a CA practice portal with client access and document workflows, and opt-in WhatsApp receipts and reminders. |

The order is proposed. Confirm provider access, representative test data, and the supported assessment year or filing period for each module before assigning a release date.

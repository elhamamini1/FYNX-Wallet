# Wallet monitoring and notification record

On December 14, 2026 the owner selected the FYNX team email inbox. Google Cloud Monitoring reports an enabled email channel and three enabled Wallet policies in the shared project. Other channels were left in place.

| Policy | Trigger |
| --- | --- |
| FYNX Wallet · service failure | The workspace or waitlist service logs an error, returns a server error or receives the designated verification log. |
| FYNX Wallet · sign-in and access denied | A workspace or waitlist HTTP request returns 401 or 403. This does not cover every identity provider failure. |
| FYNX Wallet · access policy changed | A matching access policy audit event refers to Wallet. |

Each policy has a 30-minute notification interval. A separate monthly budget covers the **shared Firebase project**, with actual spend thresholds of 50%, 90% and 100% of the previous month. The baseline changes monthly. This is a notification and cannot cap spending. Confirm that the baseline is appropriate before launch.

## Delivery check still open

Cloud Logging accepted one verification event at 7:53 PM Pacific on December 14. The log matched the service failure filter. Email delivery is unconfirmed. Do not repeat the test as part of release checks.

1. Search the designated inbox and spam folder for **FYNX Wallet · service failure** at the test time.
2. Open **Monitoring → Alerting → Incidents** in the shared project. Check the policy, event time and channel. Match the incident with the single event in Logs Explorer using the filter below.
3. Record the receipt time and responsible responder in the private operations record. If missing, check channel status, notification history and logging routing before requesting another authorized test. Never include passwords or tokens in the record.

```
logName="projects/fynx-c7a28/logs/fynx-wallet-alert-test"
jsonPayload.check="wallet-alert-verification"
```

Use [the incident guide](OPERATIONS.md) for an unexpected access change or actual service outage. The [on-demand checks](ENGINEERING-ACCEPTANCE.md) do not send email.

#!/usr/bin/env bash
# Run once in Google Cloud Shell by the owner of the Firebase project.
# It lets the "Publish the website" button of this GitHub repository, and nothing else, publish the website and the rules.
# No key is made. It can be run again safely.
set -euo pipefail

PROJECT=missmilolocuisine
NUMBER=917500743117
REPO_ID=1512742717 # Dkashomona/missmilolocuisine. The number stays the same if the name changes.
ACCOUNT="github-publish@$PROJECT.iam.gserviceaccount.com"
ROLES="roles/firebasehosting.admin roles/firebaserules.admin roles/firebasestorage.viewer roles/datastore.indexAdmin roles/serviceusage.serviceUsageConsumer"
NEEDED="firebase.projects.get firebasehosting.sites.get firebasehosting.sites.update firebaserules.rulesets.create firebaserules.rulesets.test firebaserules.releases.update firebasestorage.defaultBucket.get datastore.databases.getMetadata serviceusage.services.get"

gcloud config set project "$PROJECT" --quiet
echo "1 of 4: turning on the sign-in services"
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com

echo "2 of 4: making the publishing account"
gcloud iam service-accounts describe "$ACCOUNT" >/dev/null 2>&1 ||
  gcloud iam service-accounts create github-publish --display-name="Publish from GitHub"
sleep 10 # A new account is not known everywhere at once.
for role in $ROLES; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$ACCOUNT" --role="$role" --condition=None --quiet >/dev/null
done

echo "3 of 4: trusting the GitHub repository"
gcloud iam workload-identity-pools describe github --location=global >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"
gcloud iam workload-identity-pools providers describe missmilolocuisine --location=global --workload-identity-pool=github >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc missmilolocuisine --location=global --workload-identity-pool=github \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
    --attribute-condition="assertion.repository_id == '$REPO_ID' && assertion.event_name == 'workflow_dispatch'"
gcloud iam service-accounts add-iam-policy-binding "$ACCOUNT" --role=roles/iam.workloadIdentityUser --quiet >/dev/null \
  --member="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/github/attribute.repository_id/$REPO_ID"

echo "4 of 4: checking"
has=$(for role in $ROLES; do gcloud iam roles describe "$role" --format="value(includedPermissions)"; done | tr ';' '\n')
missing=""
for p in $NEEDED; do grep -qxF "$p" <<<"$has" || missing="$missing $p"; done
if [ -n "$missing" ]; then
  echo "Almost done. Copy this line to Claude: missing$missing"
else
  echo "DONE. GitHub can now publish."
fi

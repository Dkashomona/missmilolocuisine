#!/usr/bin/env bash
# Run once in Google Cloud Shell by the owner of the Firebase project.
# It turns on the online reader of receipts and voice recordings (functions/). Only people on the team list can use it.
# It stops by itself at about 5 dollars a month (functions/budget.js). No key is made. It can be run again safely, also to update the reader.
set -euo pipefail

PROJECT=missmilolocuisine
REGION=us-east1
ACCOUNT="receipt-reader@$PROJECT.iam.gserviceaccount.com"
BRANCH="${1:-claude/project-thread-tk84tc}"

gcloud config set project "$PROJECT" --quiet
echo "1 of 4: turning on the Google services"
gcloud services enable aiplatform.googleapis.com cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

echo "2 of 4: making an account for the reader, to check the team list and count the money used"
gcloud iam service-accounts describe "$ACCOUNT" >/dev/null 2>&1 ||
  gcloud iam service-accounts create receipt-reader --display-name="Receipt and voice reader"
sleep 10 # A new account is not known everywhere at once.
for role in roles/aiplatform.user roles/datastore.user roles/logging.logWriter; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$ACCOUNT" --role="$role" --condition=None --quiet >/dev/null
done
# New projects do not always let Google build a function without this.
NUMBER=$(gcloud projects describe "$PROJECT" --format="value(projectNumber)")
gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$NUMBER-compute@developer.gserviceaccount.com" \
  --role=roles/cloudbuild.builds.builder --condition=None --quiet >/dev/null

echo "3 of 4: getting the reader from GitHub"
FOLDER=$(mktemp -d)
git clone --quiet --depth 1 --branch "$BRANCH" https://github.com/Dkashomona/missmilolocuisine.git "$FOLDER"

echo "4 of 4: putting it online. This takes a few minutes"
# Anyone can knock, but the function itself turns away everyone who is not signed in and on the team list.
gcloud functions deploy readMoney --gen2 --runtime=nodejs22 --region="$REGION" --source="$FOLDER/functions" --entry-point=readMoney \
  --trigger-http --allow-unauthenticated --service-account="$ACCOUNT" --set-env-vars="GCLOUD_PROJECT=$PROJECT" \
  --memory=512Mi --timeout=60s --max-instances=3 --quiet >/dev/null
rm -rf "$FOLDER"
echo "DONE. Close the app and open it again. The voice button is there now."

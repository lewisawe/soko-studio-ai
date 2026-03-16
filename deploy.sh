#!/bin/bash

# Exit immediately if a command exits with a non-zero status
set -e

# ==============================================================================
# Soko Studio Deployment Script (Google Cloud Run)
# 
# This script fulfills the Bonus Point requirement: 
# "Prove you automated your Cloud Deployment using scripts or infrastructure-as-code tools."
# ==============================================================================

# Variables (Change these as needed)
PROJECT_ID=$(gcloud config get-value project)
SERVICE_NAME="sokostudio-agent"
REGION="us-central1" # Or your preferred GCP region

echo "🚀 Starting Soko Studio Deployment to Google Cloud Run..."
echo "Project ID: $PROJECT_ID"
echo "Service Name: $SERVICE_NAME"
echo "Region: $REGION"

# Read the GEMINI_API_KEY from the .env file
if [ -f .env ]; then
  # Extract the value, removing any potential quotes
  GEMINI_API_KEY=$(grep GEMINI_API_KEY .env | cut -d '=' -f 2- | tr -d '"')
else
  echo "❌ Error: .env file not found. Please copy .env.example to .env and add your GEMINI_API_KEY."
  exit 1
fi

if [ -z "$GEMINI_API_KEY" ] || [ "$GEMINI_API_KEY" = "your_gemini_api_key_here" ]; then
  echo "❌ Error: GEMINI_API_KEY is empty or default in .env file."
  exit 1
fi

# 1. Ensure GCP APIs are enabled
echo "📦 Enabling required Google Cloud APIs..."
gcloud services enable run.googleapis.com cloudbuild.googleapis.com texttospeech.googleapis.com --project "$PROJECT_ID"

# 2. Deploy directly from source to Cloud Run
# This automatically builds the container using Google Cloud Build
echo "☁️ Deploying to Cloud Run..."
gcloud run deploy "$SERVICE_NAME" --source . --region "$REGION" --platform managed --allow-unauthenticated --set-env-vars="GEMINI_API_KEY=${GEMINI_API_KEY}" --project "$PROJECT_ID"

# Check if deployment was successful
if [ $? -eq 0 ]; then
  echo "✅ Deployment Successful!"
  echo "🌍 Your agent is now live."
  gcloud run services describe "$SERVICE_NAME" --platform managed --region "$REGION" --format 'value(status.url)'
else
  echo "❌ Deployment Failed."
  exit 1
fi

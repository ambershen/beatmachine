#!/bin/sh

# Docker entrypoint script for handling environment variables in React app

# Function to replace environment variables in built files
replace_env_vars() {
    echo "Replacing environment variables in built files..."
    
    # Find all JS files in the build directory
    find /usr/share/nginx/html -name "*.js" -type f -exec sed -i \
        -e "s|VITE_AWS_REGION_PLACEHOLDER|${VITE_AWS_REGION:-us-east-1}|g" \
        -e "s|VITE_AWS_ACCESS_KEY_ID_PLACEHOLDER|${VITE_AWS_ACCESS_KEY_ID:-}|g" \
        -e "s|VITE_AWS_SECRET_ACCESS_KEY_PLACEHOLDER|${VITE_AWS_SECRET_ACCESS_KEY:-}|g" \
        -e "s|VITE_BEDROCK_MODEL_ID_PLACEHOLDER|${VITE_BEDROCK_MODEL_ID:-anthropic.claude-3-sonnet-20240229-v1:0}|g" \
        {} \;
    
    echo "Environment variables replaced successfully."
}

# Replace environment variables if they exist
if [ -n "$VITE_AWS_REGION" ] || [ -n "$VITE_AWS_ACCESS_KEY_ID" ] || [ -n "$VITE_AWS_SECRET_ACCESS_KEY" ] || [ -n "$VITE_BEDROCK_MODEL_ID" ]; then
    replace_env_vars
fi

# Execute the main command
exec "$@"
#!/bin/bash
echo "MongoDB Atlas Connection String Updater"
echo "========================================"
echo ""
echo "Enter your MongoDB Atlas connection string:"
echo "Format: mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority"
echo ""
read -p "Connection string: " MONGODB_URI

# Extract database name or use default
if [[ $MONGODB_URI == *"/?"* ]]; then
    # Replace /? with /workflow_db?
    MONGODB_URI="${MONGODB_URI/\/?/\/workflow_db?}"
elif [[ $MONGODB_URI == *"mongodb.net/"* ]] && [[ $MONGODB_URI != *"mongodb.net/workflow_db"* ]]; then
    # Add database name if not present
    MONGODB_URI="${MONGODB_URI/mongodb.net\//mongodb.net\/workflow_db}"
fi

# Update .env file
if [ -f .env ]; then
    # Check if MONGODB_URI exists in .env
    if grep -q "^MONGODB_URI=" .env; then
        # Replace existing line
        sed -i "s|^MONGODB_URI=.*|MONGODB_URI=$MONGODB_URI|" .env
        echo "✅ Updated MONGODB_URI in .env file"
    else
        # Add new line
        echo "MONGODB_URI=$MONGODB_URI" >> .env
        echo "✅ Added MONGODB_URI to .env file"
    fi
else
    echo "❌ .env file not found!"
    exit 1
fi

echo ""
echo "Updated connection string:"
grep "^MONGODB_URI=" .env

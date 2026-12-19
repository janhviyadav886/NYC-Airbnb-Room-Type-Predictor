import joblib
import os

# Load your existing trained model
model = joblib.load("Model_Pipeline.pkl")

# Save it with compression
joblib.dump(
    model,
    "Model_Pipeline_compressed.pkl",
    compress=3
)

# Check the new size
size = os.path.getsize("Model_Pipeline_compressed.pkl") / (1024 * 1024)

print("Compressed model size:", round(size, 2), "MB")
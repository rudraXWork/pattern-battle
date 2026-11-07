1. Rearrange t[j] - t[i] = j - i so that each side mentions only one checkpoint.
2. Two checkpoints are steady exactly when t[i] - i equals t[j] - j.
3. Walk left to right with a hash map from t - i to how many earlier checkpoints had that value. Add the count before recording the current checkpoint, and use a 64-bit total.

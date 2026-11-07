#include <iostream>
#include <unordered_map>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    unordered_map<long long, long long> seen;
    seen.reserve(n * 2);
    long long pairs = 0;
    for (int i = 0; i < n; i++) {
        long long t;
        cin >> t;
        long long &count = seen[t - i];
        pairs += count;
        count++;
    }
    cout << pairs << '\n';
}

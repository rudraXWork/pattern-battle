#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long energy;
    cin >> n >> energy;
    vector<long long> d(n);
    for (auto &x : d) cin >> x;
    long long used = 0;
    int left = 0, best = 0;
    for (int right = 0; right < n; right++) {
        used += d[right];
        while (used > energy) used -= d[left++];
        best = max(best, right - left + 1);
    }
    cout << best << '\n';
}

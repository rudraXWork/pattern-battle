#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    cin >> n >> k;
    vector<long long> legs(n);
    long long lo = 0, hi = 0;
    for (auto &l : legs) { cin >> l; lo = max(lo, l); hi += l; }
    auto runnersNeeded = [&](long long limit) {
        int runners = 1;
        long long current = 0;
        for (long long l : legs) {
            if (current + l > limit) { runners++; current = 0; }
            current += l;
        }
        return runners;
    };
    while (lo < hi) {
        long long mid = (lo + hi) / 2;
        if (runnersNeeded(mid) <= k) hi = mid; else lo = mid + 1;
    }
    cout << lo << '\n';
}

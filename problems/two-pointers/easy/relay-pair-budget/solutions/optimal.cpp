#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long budget;
    cin >> n >> budget;
    vector<long long> costs(n);
    for (auto &cost : costs) cin >> cost;
    int left = 0, right = n - 1;
    long long count = 0;
    while (left < right) {
        if (costs[left] + costs[right] <= budget) {
            count += right - left;
            left++;
        } else right--;
    }
    cout << count << '\n';
}

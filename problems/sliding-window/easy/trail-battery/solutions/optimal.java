import java.io.*;

public class Main {
    // Reads whitespace-separated integers quickly; Scanner is slow for 100000 numbers.
    static final DataInputStream in = new DataInputStream(new BufferedInputStream(System.in, 1 << 16));
    static long next() throws IOException {
        int c = in.read();
        while (c != '-' && (c < '0' || c > '9')) c = in.read();
        boolean neg = c == '-';
        if (neg) c = in.read();
        long v = 0;
        while (c >= '0' && c <= '9') { v = v * 10 + (c - '0'); c = in.read(); }
        return neg ? -v : v;
    }

    public static void main(String[] args) throws IOException {
        int n = (int) next();
        long energy = next();
        long[] d = new long[n];
        for (int i = 0; i < n; i++) d[i] = next();
        long used = 0;
        int left = 0, best = 0;
        for (int right = 0; right < n; right++) {
            used += d[right];
            while (used > energy) used -= d[left++];
            best = Math.max(best, right - left + 1);
        }
        System.out.println(best);
    }
}

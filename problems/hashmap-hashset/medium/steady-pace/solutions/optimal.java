import java.io.*;
import java.util.*;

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
        HashMap<Long, Integer> seen = new HashMap<>();
        long pairs = 0;
        for (int i = 0; i < n; i++) {
            long key = next() - i;
            int before = seen.getOrDefault(key, 0);
            pairs += before;
            seen.put(key, before + 1);
        }
        System.out.println(pairs);
    }
}

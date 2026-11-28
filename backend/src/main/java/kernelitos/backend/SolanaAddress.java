package kernelitos.backend;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;
import java.util.HexFormat;

final class SolanaAddress {
    private static final String BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    private static final BigInteger RADIX = BigInteger.valueOf(58);
    private static final BigInteger FIELD = BigInteger.TWO.pow(255).subtract(BigInteger.valueOf(19));
    private static final BigInteger D = BigInteger.valueOf(-121665)
        .multiply(BigInteger.valueOf(121666).modInverse(FIELD)).mod(FIELD);

    private SolanaAddress() {}

    static byte[] decode(String value, int size) {
        BigInteger number = BigInteger.ZERO;
        int zeros = 0;
        while (zeros < value.length() && value.charAt(zeros) == '1') {
            zeros++;
        }
        for (int i = zeros; i < value.length(); i++) {
            int digit = BASE58.indexOf(value.charAt(i));
            if (digit < 0) {
                throw new IllegalArgumentException("Base58 inválido");
            }
            number = number.multiply(RADIX).add(BigInteger.valueOf(digit));
        }
        byte[] bytes = number.signum() == 0 ? new byte[0] : number.toByteArray();
        int offset = bytes.length > 0 && bytes[0] == 0 ? 1 : 0;
        if (zeros + bytes.length - offset != size) {
            throw new IllegalArgumentException("Longitud Base58 inválida");
        }
        byte[] result = new byte[size];
        System.arraycopy(bytes, offset, result, zeros, bytes.length - offset);
        return result;
    }

    static String encode(byte[] bytes) {
        BigInteger number = new BigInteger(1, bytes);
        StringBuilder encoded = new StringBuilder();
        while (number.signum() != 0) {
            BigInteger[] division = number.divideAndRemainder(RADIX);
            encoded.append(BASE58.charAt(division[1].intValue()));
            number = division[0];
        }
        for (byte value : bytes) {
            if (value != 0) {
                break;
            }
            encoded.append('1');
        }
        return encoded.reverse().toString();
    }

    static Pda derive(byte[] program, byte[]... seeds) {
        byte[] suffix = utf8("ProgramDerivedAddress");
        for (int bump = 255; bump >= 0; bump--) {
            MessageDigest hash = sha256();
            for (byte[] seed : seeds) {
                hash.update(seed);
            }
            hash.update((byte) bump);
            hash.update(program);
            byte[] address = hash.digest(suffix);
            if (!onCurve(address)) {
                return new Pda(encode(address), bump);
            }
        }
        throw new IllegalStateException("No se pudo derivar una PDA");
    }

    private static boolean onCurve(byte[] compressed) {
        byte[] yBytes = Arrays.copyOf(compressed, compressed.length);
        yBytes[31] &= 0x7f;
        for (int i = 0; i < 16; i++) {
            byte left = yBytes[i];
            yBytes[i] = yBytes[31 - i];
            yBytes[31 - i] = left;
        }
        BigInteger y = new BigInteger(1, yBytes);
        BigInteger y2 = y.multiply(y).mod(FIELD);
        BigInteger denominator = D.multiply(y2).add(BigInteger.ONE).mod(FIELD);
        if (denominator.signum() == 0) {
            return false;
        }
        BigInteger x2 = y2.subtract(BigInteger.ONE).multiply(denominator.modInverse(FIELD)).mod(FIELD);
        return x2.signum() == 0 || x2.modPow(FIELD.subtract(BigInteger.ONE).shiftRight(1), FIELD).equals(BigInteger.ONE);
    }

    static MessageDigest sha256() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    static byte[] utf8(String value) {
        return value.getBytes(StandardCharsets.UTF_8);
    }

    record Pda(String address, int bump) {}
}

package demo;

public class PaymentService {
    public double calculateRefund(double paidAmount, double usedAmount) {
        if (paidAmount < 0 || usedAmount < 0) {
            throw new IllegalArgumentException("Amounts must be non-negative");
        }
        return Math.max(0, paidAmount - usedAmount);
    }
}

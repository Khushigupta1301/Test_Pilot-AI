package demo;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PaymentServiceTest {
    private final PaymentService service = new PaymentService();

    @Test
    void refundIsRemainingAmount() {
        assertEquals(40.0, service.calculateRefund(100.0, 60.0));
    }

    @Test
    void refundCannotBeNegative() {
        assertEquals(0.0, service.calculateRefund(30.0, 50.0));
    }

    @Test
    void negativeAmountIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> service.calculateRefund(-1.0, 0.0));
    }
}

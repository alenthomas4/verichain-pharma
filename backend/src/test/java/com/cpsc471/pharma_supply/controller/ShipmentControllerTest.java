package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.enums.Status;
import com.cpsc471.pharma_supply.model.Shipment;
import com.cpsc471.pharma_supply.service.ShipmentService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ShipmentController.class)
public class ShipmentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ShipmentService service;

    @Autowired
    private ObjectMapper objectMapper;

    private Shipment makeShipment(Long id, Long sender, Long receiver, Status status) {
        Shipment s = new Shipment();
        s.setShipmentId(id);
        s.setSenderFacilityId(sender);
        s.setReceiverFacilityId(receiver);
        s.setShipmentStatus(status);
        s.setShipTimestamp(LocalDateTime.of(2026, 3, 24, 9, 15));
        return s;
    }

    @Test
    void getAllShipments_returnsOkWithList() throws Exception {
        List<Shipment> shipments = List.of(
                makeShipment(1001L, 1L, 2L, Status.IN_TRANSIT),
                makeShipment(1002L, 2L, 3L, Status.DELIVERED)
        );
        when(service.getAllShipments()).thenReturn(shipments);

        mockMvc.perform(get("/api/shipments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].shipmentId").value(1001))
                .andExpect(jsonPath("$[1].shipmentId").value(1002));

        verify(service, times(1)).getAllShipments();
    }

    @Test
    void getShipmentById_found_returnsOk() throws Exception {
        Shipment shipment = makeShipment(1001L, 1L, 2L, Status.IN_TRANSIT);
        when(service.getShipmentById(1001L)).thenReturn(Optional.of(shipment));

        mockMvc.perform(get("/api/shipments/1001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shipmentId").value(1001));

        verify(service, times(1)).getShipmentById(1001L);
    }

    @Test
    void getShipmentById_notFound_returns404() throws Exception {
        when(service.getShipmentById(999L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/shipments/999"))
                .andExpect(status().isNotFound());

        verify(service, times(1)).getShipmentById(999L);
    }

    @Test
    void getShipmentByStatus_returnsMatchingShipments() throws Exception {
        List<Shipment> shipments = List.of(makeShipment(1001L, 1L, 2L, Status.IN_TRANSIT));
        when(service.getShipmentByStatus(Status.IN_TRANSIT)).thenReturn(shipments);

        mockMvc.perform(get("/api/shipments/status/IN_TRANSIT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].shipmentId").value(1001));

        verify(service, times(1)).getShipmentByStatus(Status.IN_TRANSIT);
    }

    @Test
    void createShipment_returnsCreated() throws Exception {
        Shipment shipment = makeShipment(1005L, 1L, 3L, Status.PENDING);
        doNothing().when(service).createShipment(any(Shipment.class));

        mockMvc.perform(post("/api/shipments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(shipment)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.shipmentId").value(1005));

        verify(service, times(1)).createShipment(any(Shipment.class));
    }
}

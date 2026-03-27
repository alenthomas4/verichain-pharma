INSERT INTO alien (id, name, tech) VALUES (101, 'kiran', 'blockchain');

INSERT INTO facility (facility_id, name) VALUES
    (1, 'Facility A'),
    (2, 'Facility B'),
    (3, 'Facility C');

INSERT INTO shipment (
    shipment_id,
    sender_facility_id,
    receiver_facility_id,
    shipment_status,
    ship_timestamp,
    receive_timestamp
) VALUES
      (1001, 1, 2, 'IN_TRANSIT',  '2026-03-24 09:15:00', NULL),
      (1002, 2, 3, 'DELIVERED',   '2026-03-20 13:45:00', '2026-03-22 10:10:00'),
      (1003, 3, 1, 'PENDING',     NULL,                  NULL),
      (1004, 1, 3, 'IN_TRANSIT',  '2026-03-25 16:30:00', NULL);

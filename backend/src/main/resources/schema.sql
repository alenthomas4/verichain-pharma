DROP TABLE IF EXISTS shipment CASCADE;
DROP TABLE IF EXISTS facility CASCADE;
DROP TABLE IF EXISTS alien CASCADE;

DROP TYPE IF EXISTS shipment_status CASCADE;

CREATE type shipment_status AS ENUM (
     'PENDING',
    'IN_TRANSIT',
    'DELIVERED',
    'DELAYED',
    'CANCELLED'
);


CREATE TABLE alien (
    id   INT PRIMARY KEY,
    name VARCHAR(20),
    tech VARCHAR(50)
);

CREATE TABLE facility (
    facility_id SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL
);


CREATE TABLE shipment (
    shipment_id          SERIAL PRIMARY KEY,
    sender_facility_id   INT          NOT NULL,
    receiver_facility_id INT          NOT NULL,
    shipment_status      shipment_status NOT NULL DEFAULT 'PENDING',
    ship_timestamp       TIMESTAMP,
    receive_timestamp    TIMESTAMP,
    CONSTRAINT fk_shipment_sender
        FOREIGN KEY (sender_facility_id) REFERENCES facility(facility_id)
            ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_shipment_receiver
        FOREIGN KEY (receiver_facility_id) REFERENCES facility(facility_id)
            ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_sender_receiver_diff
        CHECK (sender_facility_id <> receiver_facility_id)
);

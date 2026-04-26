-- Cleaned schema.sql for Spring Boot initialization
-- NOTE: Removed database-level commands (DROP DATABASE / CREATE DATABASE / \c)
-- Use lowercase unquoted identifiers so Postgres resolves names predictably

-- Drop types and tables in safe order so schema.sql can be re-run
DROP TABLE IF EXISTS creates CASCADE;
DROP TABLE IF EXISTS writes CASCADE;
DROP TABLE IF EXISTS produces CASCADE;
DROP TABLE IF EXISTS tracks CASCADE;
DROP TABLE IF EXISTS maintains CASCADE;
DROP TABLE IF EXISTS sends CASCADE;
DROP TABLE IF EXISTS receives CASCADE;
DROP TABLE IF EXISTS discrepancy_report CASCADE;
DROP TABLE IF EXISTS inventory_record CASCADE;
DROP TABLE IF EXISTS audit_log CASCADE;
DROP TABLE IF EXISTS warehouse_mgr CASCADE;
DROP TABLE IF EXISTS auditor CASCADE;
DROP TABLE IF EXISTS pharmacist CASCADE;
DROP TABLE IF EXISTS user_account CASCADE;
DROP TABLE IF EXISTS grants CASCADE;
DROP TABLE IF EXISTS permission CASCADE;
DROP TABLE IF EXISTS role CASCADE;
DROP TABLE IF EXISTS shipment_item CASCADE;
DROP TABLE IF EXISTS shipment CASCADE;
DROP TYPE IF EXISTS shipment_status CASCADE;
DROP TABLE IF EXISTS drug_batch CASCADE;
DROP TABLE IF EXISTS noncontrolled_drug CASCADE;
DROP TABLE IF EXISTS controlled_drug CASCADE;
DROP TABLE IF EXISTS drug CASCADE;
DROP TABLE IF EXISTS manufacturing_site CASCADE;
DROP TABLE IF EXISTS warehouse CASCADE;
DROP TABLE IF EXISTS pharmacy CASCADE;
DROP TABLE IF EXISTS facility CASCADE;
DROP TABLE IF EXISTS pharmaceutical_company CASCADE;

-- Type definitions
CREATE TYPE shipment_status AS ENUM (
    'PENDING',
    'IN_TRANSIT',
    'DELIVERED',
    'DELAYED',
    'CANCELLED'
);

-- Core tables
CREATE TABLE pharmaceutical_company (
    companyid SERIAL NOT NULL,
    companyname VARCHAR(255) NOT NULL,
    headofficeaddress VARCHAR(255),
    PRIMARY KEY (companyid)
);

CREATE TABLE facility (
    facilityid SERIAL NOT NULL,
    pcompanyid INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(255),
    type VARCHAR(50) NOT NULL,
    PRIMARY KEY (facilityid),
    FOREIGN KEY (pcompanyid) REFERENCES pharmaceutical_company(companyid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE pharmacy (
    facilityid INT NOT NULL,
    PRIMARY KEY (facilityid),
    FOREIGN KEY (facilityid) REFERENCES facility(facilityid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE warehouse (
    facilityid INT NOT NULL,
    PRIMARY KEY (facilityid),
    FOREIGN KEY (facilityid) REFERENCES facility(facilityid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE manufacturing_site (
    facilityid INT NOT NULL,
    PRIMARY KEY (facilityid),
    FOREIGN KEY (facilityid) REFERENCES facility(facilityid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE drug (
    drugid SERIAL NOT NULL,
    drugname VARCHAR(255) NOT NULL,
    strength VARCHAR(100),
    form VARCHAR(100),
    PRIMARY KEY (drugid)
);

CREATE TABLE controlled_drug (
    drugid INT NOT NULL,
    scheduleclass VARCHAR(50) NOT NULL,
    PRIMARY KEY (drugid),
    FOREIGN KEY (drugid) REFERENCES drug(drugid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE noncontrolled_drug (
    drugid INT NOT NULL,
    PRIMARY KEY (drugid),
    FOREIGN KEY (drugid) REFERENCES drug(drugid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE drug_batch (
    batchno VARCHAR(100) NOT NULL,
    drugid INT NOT NULL,
    expirydate DATE NOT NULL,
    initialqtyproduced INT NOT NULL CHECK (initialqtyproduced >= 0),
    manufacturedate DATE NOT NULL,
    PRIMARY KEY (batchno, drugid),
    FOREIGN KEY (drugid) REFERENCES drug(drugid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE shipment (
    shipmentid SERIAL NOT NULL,
    senderfacilityid INT NOT NULL,
    receiverfacilityid INT NOT NULL,
    shipmentstatus shipment_status NOT NULL DEFAULT 'PENDING',
    shiptimestamp TIMESTAMP,
    receivetimestamp TIMESTAMP,
    PRIMARY KEY (shipmentid),
    CONSTRAINT fk_shipment_sender FOREIGN KEY (senderfacilityid)
        REFERENCES facility(facilityid) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_shipment_receiver FOREIGN KEY (receiverfacilityid)
        REFERENCES facility(facilityid) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_sender_receiver_diff CHECK (senderfacilityid <> receiverfacilityid)
);

CREATE TABLE shipment_item (
    shipmentid INT NOT NULL,
    lineno INT NOT NULL,
    drugid INT NOT NULL,
    batchno VARCHAR(100) NOT NULL,
    qtyshipped INT NOT NULL CHECK (qtyshipped >= 0),
    PRIMARY KEY (shipmentid, lineno),
    FOREIGN KEY (shipmentid) REFERENCES shipment(shipmentid)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (batchno, drugid) REFERENCES drug_batch(batchno, drugid)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE role (
    roleid SERIAL NOT NULL,
    rolename VARCHAR(100) NOT NULL,
    PRIMARY KEY (roleid)
);

CREATE TABLE permission (
    permissionid SERIAL NOT NULL,
    permissionname VARCHAR(100) NOT NULL,
    PRIMARY KEY (permissionid)
);

CREATE TABLE grants (
    roleid INT NOT NULL,
    permissionid INT NOT NULL,
    PRIMARY KEY (roleid, permissionid),
    FOREIGN KEY (roleid) REFERENCES role(roleid)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (permissionid) REFERENCES permission(permissionid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE user_account (
    userid SERIAL NOT NULL,
    roleid INT NOT NULL,
    facilityid INT,
    username VARCHAR(255) NOT NULL UNIQUE,
    fullname VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    passwordhash VARCHAR(255) NOT NULL,
    accountstatus VARCHAR(50) NOT NULL,
    PRIMARY KEY (userid),
    FOREIGN KEY (roleid) REFERENCES role(roleid)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (facilityid) REFERENCES facility(facilityid)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE pharmacist (
    userid INT NOT NULL,
    PRIMARY KEY (userid),
    FOREIGN KEY (userid) REFERENCES user_account(userid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE auditor (
    userid INT NOT NULL,
    PRIMARY KEY (userid),
    FOREIGN KEY (userid) REFERENCES user_account(userid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE warehouse_mgr (
    userid INT NOT NULL,
    PRIMARY KEY (userid),
    FOREIGN KEY (userid) REFERENCES user_account(userid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE audit_log (
    logid SERIAL NOT NULL,
    userid INT NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actiontype VARCHAR(100) NOT NULL,
    objecttype VARCHAR(100) NOT NULL,
    objectid VARCHAR(100) NOT NULL,
    PRIMARY KEY (logid),
    FOREIGN KEY (userid) REFERENCES user_account(userid)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE inventory_record (
    storagelocation VARCHAR(255) NOT NULL,
    drugid INT NOT NULL,
    batchno VARCHAR(100) NOT NULL,
    actualqty INT NOT NULL CHECK (actualqty >= 0),
    lastcounttimestamp TIMESTAMP,
    expectedqty INT NOT NULL CHECK (expectedqty >= 0),
    PRIMARY KEY (storagelocation, drugid, batchno),
    FOREIGN KEY (batchno, drugid) REFERENCES drug_batch(batchno, drugid)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE discrepancy_report (
    reportid SERIAL NOT NULL,
    facilityid INT NOT NULL,
    drugid INT NOT NULL,
    batchno VARCHAR(100) NOT NULL,
    shipmentid INT,
    discrepancytype VARCHAR(100) NOT NULL,
    severitylevel VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL,
    createdtimestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (reportid),
    FOREIGN KEY (facilityid) REFERENCES facility(facilityid)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (batchno, drugid) REFERENCES drug_batch(batchno, drugid)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (shipmentid) REFERENCES shipment(shipmentid)
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE receives (
    facilityid INT NOT NULL,
    shipmentid INT NOT NULL,
    PRIMARY KEY (facilityid, shipmentid),
    FOREIGN KEY (facilityid) REFERENCES facility(facilityid)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (shipmentid) REFERENCES shipment(shipmentid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE sends (
    facilityid INT NOT NULL,
    shipmentid INT NOT NULL,
    PRIMARY KEY (facilityid, shipmentid),
    FOREIGN KEY (facilityid) REFERENCES facility(facilityid)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (shipmentid) REFERENCES shipment(shipmentid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE maintains (
    facilityid INT NOT NULL,
    storagelocation VARCHAR(255) NOT NULL,
    drugid INT NOT NULL,
    batchno VARCHAR(100) NOT NULL,
    PRIMARY KEY (facilityid, storagelocation, drugid, batchno),
    FOREIGN KEY (facilityid) REFERENCES facility(facilityid)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (storagelocation, drugid, batchno)
        REFERENCES inventory_record(storagelocation, drugid, batchno)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE tracks (
    batchno VARCHAR(100) NOT NULL,
    drugid INT NOT NULL,
    storagelocation VARCHAR(255) NOT NULL,
    PRIMARY KEY (batchno, drugid, storagelocation),
    FOREIGN KEY (batchno, drugid) REFERENCES drug_batch(batchno, drugid)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (storagelocation, drugid, batchno)
        REFERENCES inventory_record(storagelocation, drugid, batchno)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE creates (
    userid INT NOT NULL,
    reportid INT NOT NULL,
    PRIMARY KEY (userid, reportid),
    FOREIGN KEY (userid) REFERENCES user_account(userid)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (reportid) REFERENCES discrepancy_report(reportid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE writes (
    userid INT NOT NULL,
    logid INT NOT NULL,
    PRIMARY KEY (userid, logid),
    FOREIGN KEY (userid) REFERENCES user_account(userid)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (logid) REFERENCES audit_log(logid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE produces (
    facilityid INT NOT NULL,
    batchno VARCHAR(100) NOT NULL,
    drugid INT NOT NULL,
    PRIMARY KEY (facilityid, batchno, drugid),
    FOREIGN KEY (facilityid) REFERENCES manufacturing_site(facilityid)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (batchno, drugid) REFERENCES drug_batch(batchno, drugid)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS refresh_token (
    token_id SERIAL PRIMARY KEY,
    userid BIGINT NOT NULL,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    token_family VARCHAR(255) NOT NULL,
    expiry_date TIMESTAMP NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_user_refresh FOREIGN KEY (userid) REFERENCES user_account(userid) ON DELETE CASCADE
);

-- Add an index for faster lookups during login/refresh
CREATE INDEX IF NOT EXISTS idx_token_hash ON refresh_token(token_hash);

-- End of schema

-- Sample data for pharmaceutical supply chain tracking system

-- pharmaceutical_company
INSERT INTO pharmaceutical_company (companyid, companyname, headofficeaddress)
VALUES
    (1, 'Berries Unlimited', '240 Johnson Ave, Winnipeg, MB'),
    (2, 'MedMel Drugs', '1103 Health Ave, Toronto, ON');

-- facility
INSERT INTO facility (facilityid, pcompanyid, name, address, type)
VALUES
    (1, 1, 'PharmaCentral Warehouse', '714 Supply Rd NW, Calgary, AB', 'Warehouse'),
    (2, 1, 'Calgary Downtown Pharmacy', '200 Main St, Calgary, AB', 'Pharmacy'),
    (3, 2, 'Toronto Manufacturing Site', '55 Industry Ave, Toronto, ON', 'Manufacturing Site');

-- subtype tables
INSERT INTO warehouse (facilityid)
VALUES (1);

INSERT INTO pharmacy (facilityid)
VALUES (2);

INSERT INTO manufacturing_site (facilityid)
VALUES (3);

-- drug
INSERT INTO drug (drugid, drugname, strength, form)
VALUES
    (1, 'Vyvanse', '20mg', 'Tablet'),
    (2, 'Amoxicillin', '500mg', 'Capsule'),
    (3, 'Oxycodone', '10mg', 'Tablet');

INSERT INTO controlled_drug (drugid, scheduleclass)
VALUES
    (1, 'Schedule III'),
    (3, 'Schedule II');

INSERT INTO noncontrolled_drug (drugid)
VALUES
    (2);

-- drug_batch
INSERT INTO drug_batch (batchno, drugid, expirydate, initialqtyproduced, manufacturedate)
VALUES
    ('BATCH-001', 1, '2028-06-30', 5000, '2026-02-15'),
    ('BATCH-002', 2, '2027-12-31', 3000, '2026-02-20'),
    ('BATCH-003', 3, '2028-03-31', 2000, '2026-02-25');

-- produces
INSERT INTO produces (facilityid, batchno, drugid)
VALUES
    (3, 'BATCH-001', 1),
    (3, 'BATCH-002', 2),
    (3, 'BATCH-003', 3);

-- role
INSERT INTO role (roleid, rolename)
VALUES
    (1, 'Pharmacist'),
    (2, 'Auditor'),
    (3, 'Warehouse Manager'),
    (4, 'ADMIN'),
    (5, 'MANUFACTURER');

-- permission
INSERT INTO permission (permissionid, permissionname)
VALUES
    (1, 'VIEW_INVENTORY'),
    (2, 'UPDATE_INVENTORY'),
    (3, 'CREATE_REPORT'),
    (4, 'MANAGE_SHIPMENTS'),
    (5, 'VIEW_AUDIT_LOG');

-- grants
INSERT INTO grants (roleid, permissionid)
VALUES
    (1, 1),
    (1, 2),
    (2, 3),
    (2, 5),
    (3, 4),
    (3, 1);

-- user_account
INSERT INTO user_account (userid, roleid, facilityid, username, fullname, email, passwordhash, accountstatus)
VALUES
    (1, 1, 2, 'alicej', 'Alice Johnson', 'alicej@pharmacore.com', 'SEED_PLACEHOLDER', 'Active'),
    (2, 2, 2, 'bobsmith', 'Bob Smith', 'bob.audit@pharmacore.com', 'SEED_PLACEHOLDER', 'Active'),
    (3, 3, 1, 'carolw', 'Carol White', 'carol.wm@pharmacore.com', 'SEED_PLACEHOLDER', 'Active');

-- user subtype tables
INSERT INTO pharmacist (userid)
VALUES (1);

INSERT INTO auditor (userid)
VALUES (2);

INSERT INTO warehouse_mgr (userid)
VALUES (3);

-- shipment
INSERT INTO shipment (shipmentid, senderfacilityid, receiverfacilityid, shipmentstatus, shiptimestamp, receivetimestamp)
VALUES
    (1001, 1, 2, 'IN_TRANSIT', '2026-03-24 09:15:00', NULL),
    (1002, 3, 1, 'DELIVERED', '2026-03-20 13:45:00', '2026-03-22 10:10:00'),
    (1003, 3, 2, 'PENDING', NULL, NULL),
    (1004, 1, 2, 'DELAYED', '2026-03-25 16:30:00', NULL);

-- sends / receives
INSERT INTO sends (facilityid, shipmentid)
VALUES
    (1, 1001),
    (3, 1002),
    (3, 1003),
    (1, 1004);

INSERT INTO receives (facilityid, shipmentid)
VALUES
    (2, 1001),
    (1, 1002),
    (2, 1003),
    (2, 1004);

-- shipment_item
INSERT INTO shipment_item (shipmentid, lineno, drugid, batchno, qtyshipped)
VALUES
    (1001, 1, 1, 'BATCH-001', 200),
    (1002, 1, 2, 'BATCH-002', 150),
    (1003, 1, 3, 'BATCH-003', 100),
    (1004, 1, 1, 'BATCH-001', 75),
    (1004, 2, 3, 'BATCH-003', 50);

-- inventory_record
INSERT INTO inventory_record (storagelocation, drugid, batchno, actualqty, lastcounttimestamp, expectedqty)
VALUES
    ('Aisle-A-Shelf-3', 1, 'BATCH-001', 500, '2026-03-26 09:00:00', 500),
    ('Aisle-B-Shelf-1', 2, 'BATCH-002', 300, '2026-03-26 09:10:00', 300),
    ('Vault-Cabinet-2', 3, 'BATCH-003', 180, '2026-03-26 09:20:00', 200);

-- maintains
INSERT INTO maintains (facilityid, storagelocation, drugid, batchno)
VALUES
    (2, 'Aisle-A-Shelf-3', 1, 'BATCH-001'),
    (1, 'Aisle-B-Shelf-1', 2, 'BATCH-002'),
    (2, 'Vault-Cabinet-2', 3, 'BATCH-003');

-- tracks
INSERT INTO tracks (batchno, drugid, storagelocation)
VALUES
    ('BATCH-001', 1, 'Aisle-A-Shelf-3'),
    ('BATCH-002', 2, 'Aisle-B-Shelf-1'),
    ('BATCH-003', 3, 'Vault-Cabinet-2');

-- discrepancy_report
INSERT INTO discrepancy_report (reportid, facilityid, drugid, batchno, shipmentid, discrepancytype, severitylevel, status, createdtimestamp)
VALUES
    (1, 2, 3, 'BATCH-003', 1003, 'Missing Quantity', 'High', 'Open', '2026-03-26 10:00:00'),
    (2, 1, 2, 'BATCH-002', 1002, 'Count Mismatch', 'Medium', 'Under Review', '2026-03-26 10:15:00');

-- creates
INSERT INTO creates (userid, reportid)
VALUES
    (2, 1),
    (2, 2);

-- audit_log
INSERT INTO audit_log (logid, userid, timestamp, actiontype, objecttype, objectid)
VALUES
    (1, 1, '2026-03-26 11:00:00', 'UPDATE', 'INVENTORY_RECORD', 'Aisle-A-Shelf-3'),
    (2, 2, '2026-03-26 11:10:00', 'INSERT', 'DISCREPANCY_REPORT', '1'),
    (3, 3, '2026-03-26 11:20:00', 'CREATE', 'SHIPMENT', '1004');

-- writes
INSERT INTO writes (userid, logid)
VALUES
    (1, 1),
    (2, 2),
    (3, 3);

-- Reset sequences to max seeded ID so auto-increment doesn't collide
SELECT setval('pharmaceutical_company_companyid_seq', (SELECT MAX(companyid) FROM pharmaceutical_company));
SELECT setval('facility_facilityid_seq', (SELECT MAX(facilityid) FROM facility));
SELECT setval('drug_drugid_seq', (SELECT MAX(drugid) FROM drug));
SELECT setval('shipment_shipmentid_seq', (SELECT MAX(shipmentid) FROM shipment));
SELECT setval('role_roleid_seq', (SELECT MAX(roleid) FROM role));
SELECT setval('permission_permissionid_seq', (SELECT MAX(permissionid) FROM permission));
SELECT setval('user_account_userid_seq', (SELECT MAX(userid) FROM user_account));
SELECT setval('audit_log_logid_seq', (SELECT MAX(logid) FROM audit_log));
SELECT setval('discrepancy_report_reportid_seq', (SELECT MAX(reportid) FROM discrepancy_report));
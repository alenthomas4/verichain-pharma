package com.cpsc471.pharma_supply;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;

public class PostgresqlConnector {
    static final String JDBC_URL = "jdbc:postgresql://localhost:5432/verichain?currentSchema=public&user=alenthomas&password=";

    public static void main(String[] args) throws SQLException {
        try (Connection connection = DriverManager.getConnection(JDBC_URL);
             Statement statement = connection.createStatement()) {

            var createTasksTable = "CREATE TABLE IF NOT EXISTS TASKS (id SERIAL PRIMARY KEY, name VARCHAR(255))";
            statement.execute(createTasksTable);

            var createDrugTable = "CREATE TABLE IF NOT EXISTS DRUG (id SERIAL PRIMARY KEY, name VARCHAR(255), label VARCHAR(255))";
            statement.execute(createDrugTable);

            System.out.println("Tables created or already exist");

            var insertSQL = "insert into TASKS (name) values (?)" ;
            var preparedStatement = connection.prepareStatement(insertSQL);
            preparedStatement.setString(1, "learn jdbc and postgres");
            preparedStatement.execute();
            System.out.println("record created");



        }
    }
}

package com.cpsc471.pharma_supply;

import com.cpsc471.pharma_supply.model.Alien;
import com.cpsc471.pharma_supply.repository.SampleRepository;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ApplicationContext;

@SpringBootApplication
public class Application {

	public static void main(String[] args) {


		ApplicationContext context = SpringApplication.run(Application.class, args);

		Alien alien1 = new Alien();
		alien1.setId(111);
		alien1.setName("Navin");
		alien1.setTech("Java");

		SampleRepository repo = context.getBean(SampleRepository.class);
		repo.save(alien1);

		System.out.println(repo.findAll());

	}
}

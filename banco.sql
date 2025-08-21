create database if not exists buscacep;
use buscacep
create table cep(
	id_cep int auto_increment primary key,
    cep varchar(8) not null,
    logradouro varchar(255) not null,
    bairro varchar(50) not null,
    cidade varchar(50) not null,
    estado varchar(50) not null
);

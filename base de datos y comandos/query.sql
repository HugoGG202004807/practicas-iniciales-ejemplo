# Insertar datos en la tabla profesores

insert into Profesores (nombres, apellidos)
select distinct nombres, apellidos
from temporal;


# Insertar datos en la tabla cursos
insert into Cursos (nombre_curso, id_profesor)
select
	t.nombre_curso,
    p.id_profesor
from temporal t
join Profesores p
on p.nombres = t.nombres
and p.apellidos = t.apellidos;
;
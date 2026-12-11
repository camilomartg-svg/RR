export interface TriviaQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
  answerIndex: number;
}

export interface RawTriviaItem {
  category: string;
  question: string;
  answer: string;
  distractors: [string, string, string];
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickDistractors(
  pool: string[],
  correct: string,
  seedKey: string
): [string, string, string] {
  const uniquePool = Array.from(new Set(pool.filter((x) => x !== correct)));
  const start = hashSeed(seedKey) % uniquePool.length;
  const step = (hashSeed(seedKey + '_s') % Math.max(1, uniquePool.length - 1)) + 1;
  const picked: string[] = [];
  let idx = start;
  let guard = 0;
  while (picked.length < 3 && guard < uniquePool.length * 3) {
    const candidate = uniquePool[idx % uniquePool.length];
    if (!picked.includes(candidate)) {
      picked.push(candidate);
    }
    idx += step;
    guard++;
  }
  return [picked[0], picked[1], picked[2]];
}

const CAPITALS: Array<[string, string]> = [
  ['España', 'Madrid'],
  ['Francia', 'París'],
  ['Italia', 'Roma'],
  ['Alemania', 'Berlín'],
  ['Portugal', 'Lisboa'],
  ['Reino Unido', 'Londres'],
  ['Irlanda', 'Dublín'],
  ['Países Bajos', 'Ámsterdam'],
  ['Bélgica', 'Bruselas'],
  ['Suiza', 'Berna'],
  ['Austria', 'Viena'],
  ['Polonia', 'Varsovia'],
  ['República Checa', 'Praga'],
  ['Hungría', 'Budapest'],
  ['Grecia', 'Atenas'],
  ['Suecia', 'Estocolmo'],
  ['Noruega', 'Oslo'],
  ['Dinamarca', 'Copenhague'],
  ['Finlandia', 'Helsinki'],
  ['Islandia', 'Reikiavik'],
  ['Rusia', 'Moscú'],
  ['Ucrania', 'Kiev'],
  ['Rumanía', 'Bucarest'],
  ['Bulgaria', 'Sofía'],
  ['Croacia', 'Zagreb'],
  ['Serbia', 'Belgrado'],
  ['Eslovenia', 'Liubliana'],
  ['Eslovaquia', 'Bratislava'],
  ['Estonia', 'Tallin'],
  ['Letonia', 'Riga'],
  ['Lituania', 'Vilna'],
  ['Turquía', 'Ankara'],
  ['Chipre', 'Nicosia'],
  ['Malta', 'La Valeta'],
  ['Colombia', 'Bogotá'],
  ['Argentina', 'Buenos Aires'],
  ['Brasil', 'Brasilia'],
  ['Chile', 'Santiago'],
  ['Perú', 'Lima'],
  ['Ecuador', 'Quito'],
  ['Venezuela', 'Caracas'],
  ['Uruguay', 'Montevideo'],
  ['Paraguay', 'Asunción'],
  ['Bolivia', 'Sucre'],
  ['México', 'Ciudad de México'],
  ['Estados Unidos', 'Washington D. C.'],
  ['Canadá', 'Ottawa'],
  ['Cuba', 'La Habana'],
  ['República Dominicana', 'Santo Domingo'],
  ['Costa Rica', 'San José'],
  ['Panamá', 'Ciudad de Panamá'],
  ['Guatemala', 'Ciudad de Guatemala'],
  ['Honduras', 'Tegucigalpa'],
  ['El Salvador', 'San Salvador'],
  ['Nicaragua', 'Managua'],
  ['Jamaica', 'Kingston'],
  ['Haití', 'Puerto Príncipe'],
  ['Japón', 'Tokio'],
  ['China', 'Pekín'],
  ['Corea del Sur', 'Seúl'],
  ['Corea del Norte', 'Pionyang'],
  ['India', 'Nueva Delhi'],
  ['Tailandia', 'Bangkok'],
  ['Vietnam', 'Hanói'],
  ['Indonesia', 'Yakarta'],
  ['Filipinas', 'Manila'],
  ['Malasia', 'Kuala Lumpur'],
  ['Pakistán', 'Islamabad'],
  ['Bangladés', 'Daca'],
  ['Irán', 'Teherán'],
  ['Irak', 'Bagdad'],
  ['Arabia Saudita', 'Riad'],
  ['Emiratos Árabes Unidos', 'Abu Dabi'],
  ['Catar', 'Doha'],
  ['Jordania', 'Amán'],
  ['Líbano', 'Beirut'],
  ['Israel', 'Jerusalén'],
  ['Kazajistán', 'Astaná'],
  ['Mongolia', 'Ulán Bator'],
  ['Nepal', 'Katmandú'],
  ['Sri Lanka', 'Sri Jayawardenepura Kotte'],
  ['Egipto', 'El Cairo'],
  ['Marruecos', 'Rabat'],
  ['Argelia', 'Argel'],
  ['Túnez', 'Túnez'],
  ['Nigeria', 'Abuya'],
  ['Kenia', 'Nairobi'],
  ['Etiopía', 'Adís Abeba'],
  ['Sudáfrica', 'Pretoria'],
  ['Ghana', 'Acra'],
  ['Senegal', 'Dakar'],
  ['Tanzania', 'Dodoma'],
  ['Angola', 'Luanda'],
  ['Camerún', 'Yaundé'],
  ['Madagascar', 'Antananarivo'],
  ['Australia', 'Canberra'],
  ['Nueva Zelanda', 'Wellington'],
  ['Fiyi', 'Suva'],
  ['Papúa Nueva Guinea', 'Puerto Moresby'],
  ['Samoa', 'Apia'],
];

const CURRENCIES: Array<[string, string]> = [
  ['Japón', 'Yen'],
  ['Reino Unido', 'Libra esterlina'],
  ['Suiza', 'Franco suizo'],
  ['Brasil', 'Real brasileño'],
  ['México', 'Peso mexicano'],
  ['Colombia', 'Peso colombiano'],
  ['Argentina', 'Peso argentino'],
  ['Perú', 'Sol'],
  ['Bolivia', 'Boliviano'],
  ['Paraguay', 'Guaraní'],
  ['Costa Rica', 'Colón costarricense'],
  ['Guatemala', 'Quetzal'],
  ['Honduras', 'Lempira'],
  ['Nicaragua', 'Córdoba'],
  ['Venezuela', 'Bolívar'],
  ['China', 'Yuan'],
  ['Corea del Sur', 'Won surcoreano'],
  ['India', 'Rupia india'],
  ['Rusia', 'Rublo'],
  ['Turquía', 'Lira turca'],
  ['Polonia', 'Zloty'],
  ['Hungría', 'Forinto'],
  ['República Checa', 'Corona checa'],
  ['Suecia', 'Corona sueca'],
  ['Noruega', 'Corona noruega'],
  ['Dinamarca', 'Corona danesa'],
  ['Tailandia', 'Baht'],
  ['Vietnam', 'Dong'],
  ['Sudáfrica', 'Rand'],
  ['Egipto', 'Libra egipcia'],
  ['Marruecos', 'Dírham marroquí'],
  ['Emiratos Árabes Unidos', 'Dírham de los EAU'],
  ['Arabia Saudita', 'Riyal saudí'],
  ['Israel', 'Nuevo shéquel'],
  ['Australia', 'Dólar australiano'],
  ['Canadá', 'Dólar canadiense'],
  ['Nigeria', 'Naira'],
  ['Kenia', 'Chelín keniano'],
  ['Filipinas', 'Peso filipino'],
  ['Malasia', 'Ringgit'],
  ['Indonesia', 'Rupia indonesia'],
  ['Ucrania', 'Grivna'],
  ['Rumanía', 'Leu rumano'],
  ['Bulgaria', 'Lev búlgaro'],
  ['Islandia', 'Corona islandesa'],
];

const ELEMENTS: Array<[string, string, number]> = [
  ['Hidrógeno', 'H', 1],
  ['Helio', 'He', 2],
  ['Litio', 'Li', 3],
  ['Berilio', 'Be', 4],
  ['Boro', 'B', 5],
  ['Carbono', 'C', 6],
  ['Nitrógeno', 'N', 7],
  ['Oxígeno', 'O', 8],
  ['Flúor', 'F', 9],
  ['Neón', 'Ne', 10],
  ['Sodio', 'Na', 11],
  ['Magnesio', 'Mg', 12],
  ['Aluminio', 'Al', 13],
  ['Silicio', 'Si', 14],
  ['Fósforo', 'P', 15],
  ['Azufre', 'S', 16],
  ['Cloro', 'Cl', 17],
  ['Argón', 'Ar', 18],
  ['Potasio', 'K', 19],
  ['Calcio', 'Ca', 20],
  ['Titanio', 'Ti', 22],
  ['Cromo', 'Cr', 24],
  ['Manganeso', 'Mn', 25],
  ['Hierro', 'Fe', 26],
  ['Cobalto', 'Co', 27],
  ['Níquel', 'Ni', 28],
  ['Cobre', 'Cu', 29],
  ['Zinc', 'Zn', 30],
  ['Arsénico', 'As', 33],
  ['Bromo', 'Br', 35],
  ['Kriptón', 'Kr', 36],
  ['Plata', 'Ag', 47],
  ['Estaño', 'Sn', 50],
  ['Yodo', 'I', 53],
  ['Xenón', 'Xe', 54],
  ['Bario', 'Ba', 56],
  ['Wolframio', 'W', 74],
  ['Platino', 'Pt', 78],
  ['Oro', 'Au', 79],
  ['Mercurio', 'Hg', 80],
  ['Plomo', 'Pb', 82],
  ['Radio', 'Ra', 88],
  ['Uranio', 'U', 92],
  ['Plutonio', 'Pu', 94],
];

const LITERATURE: Array<[string, string]> = [
  ['Cien años de soledad', 'Gabriel García Márquez'],
  ['El amor en los tiempos del cólera', 'Gabriel García Márquez'],
  ['Don Quijote de la Mancha', 'Miguel de Cervantes'],
  ['Pedro Páramo', 'Juan Rulfo'],
  ['Rayuela', 'Julio Cortázar'],
  ['Ficciones', 'Jorge Luis Borges'],
  ['La ciudad y los perros', 'Mario Vargas Llosa'],
  ['La casa de los espíritus', 'Isabel Allende'],
  ['El túnel', 'Ernesto Sabato'],
  ['Los detectives salvajes', 'Roberto Bolaño'],
  ['Como agua para chocolate', 'Laura Esquivel'],
  ['La vorágine', 'José Eustasio Rivera'],
  ['María', 'Jorge Isaacs'],
  ['La sombra del viento', 'Carlos Ruiz Zafón'],
  ['Bodas de sangre', 'Federico García Lorca'],
  ['La Celestina', 'Fernando de Rojas'],
  ['1984', 'George Orwell'],
  ['Rebelión en la granja', 'George Orwell'],
  ['Un mundo feliz', 'Aldous Huxley'],
  ['Fahrenheit 451', 'Ray Bradbury'],
  ['Crimen y castigo', 'Fiódor Dostoyevski'],
  ['Guerra y paz', 'León Tolstói'],
  ['Anna Karénina', 'León Tolstói'],
  ['La metamorfosis', 'Franz Kafka'],
  ['El proceso', 'Franz Kafka'],
  ['El principito', 'Antoine de Saint-Exupéry'],
  ['Los miserables', 'Victor Hugo'],
  ['El conde de Montecristo', 'Alejandro Dumas'],
  ['Madame Bovary', 'Gustave Flaubert'],
  ['El extranjero', 'Albert Camus'],
  ['En busca del tiempo perdido', 'Marcel Proust'],
  ['Orgullo y prejuicio', 'Jane Austen'],
  ['Frankenstein', 'Mary Shelley'],
  ['Drácula', 'Bram Stoker'],
  ['Hamlet', 'William Shakespeare'],
  ['Romeo y Julieta', 'William Shakespeare'],
  ['Macbeth', 'William Shakespeare'],
  ['La Divina Comedia', 'Dante Alighieri'],
  ['La Ilíada', 'Homero'],
  ['La Odisea', 'Homero'],
  ['El nombre de la rosa', 'Umberto Eco'],
  ['Moby-Dick', 'Herman Melville'],
  ['El gran Gatsby', 'F. Scott Fitzgerald'],
  ['El viejo y el mar', 'Ernest Hemingway'],
  ['Matar a un ruiseñor', 'Harper Lee'],
  ['Las aventuras de Tom Sawyer', 'Mark Twain'],
  ['El guardián entre el centeno', 'J. D. Salinger'],
  ['El señor de los anillos', 'J. R. R. Tolkien'],
  ['Dune', 'Frank Herbert'],
  ['Fundación', 'Isaac Asimov'],
  ['Tokio blues', 'Haruki Murakami'],
  ['Ensayo sobre la ceguera', 'José Saramago'],
  ['El perfume', 'Patrick Süskind'],
  ['Siddhartha', 'Hermann Hesse'],
  ['Ulises', 'James Joyce'],
  ['Lolita', 'Vladimir Nabokov'],
  ['Al faro', 'Virginia Woolf'],
  ['Cumbres borrascosas', 'Emily Brontë'],
  ['Jane Eyre', 'Charlotte Brontë'],
  ['El retrato de Dorian Gray', 'Oscar Wilde'],
];

const ARTWORKS: Array<[string, string]> = [
  ['La Mona Lisa', 'Leonardo da Vinci'],
  ['La última cena', 'Leonardo da Vinci'],
  ['La noche estrellada', 'Vincent van Gogh'],
  ['Los girasoles', 'Vincent van Gogh'],
  ['Guernica', 'Pablo Picasso'],
  ['Las señoritas de Avignon', 'Pablo Picasso'],
  ['La persistencia de la memoria', 'Salvador Dalí'],
  ['Las Meninas', 'Diego Velázquez'],
  ['El nacimiento de Venus', 'Sandro Botticelli'],
  ['La creación de Adán', 'Miguel Ángel'],
  ['El David (mármol)', 'Miguel Ángel'],
  ['La joven de la perla', 'Johannes Vermeer'],
  ['El grito', 'Edvard Munch'],
  ['El jardín de las delicias', 'El Bosco'],
  ['La ronda de noche', 'Rembrandt'],
  ['Impresión, sol naciente', 'Claude Monet'],
  ['El beso', 'Gustav Klimt'],
  ['La libertad guiando al pueblo', 'Eugène Delacroix'],
  ['El 3 de mayo en Madrid', 'Francisco de Goya'],
  ['Las dos Fridas', 'Frida Kahlo'],
  ['El hijo del hombre', 'René Magritte'],
  ['American Gothic', 'Grant Wood'],
  ['La gran ola de Kanagawa', 'Katsushika Hokusai'],
  ['El pensador', 'Auguste Rodin'],
  ['La escuela de Atenas', 'Rafael Sanzio'],
  ['Nighthawks (Noctámbulos)', 'Edward Hopper'],
  ['Campbell’s Soup Cans', 'Andy Warhol'],
  ['Gordo (esculturas voluminosas)', 'Fernando Botero'],
  ['La balsa de la Medusa', 'Théodore Géricault'],
  ['Saturno devorando a su hijo', 'Francisco de Goya'],
  ['Baile en el Moulin de la Galette', 'Pierre-Auguste Renoir'],
  ['La danza', 'Henri Matisse'],
  ['Composición VIII', 'Vasili Kandinski'],
  ['El caminante sobre el mar de nubes', 'Caspar David Friedrich'],
  ['El almuerzo sobre la hierba', 'Édouard Manet'],
];

const CINEMA_DIRECTORS: Array<[string, string]> = [
  ['El Padrino', 'Francis Ford Coppola'],
  ['Pulp Fiction', 'Quentin Tarantino'],
  ['Parque Jurásico', 'Steven Spielberg'],
  ['La lista de Schindler', 'Steven Spielberg'],
  ['2001: Odisea del espacio', 'Stanley Kubrick'],
  ['El resplandor', 'Stanley Kubrick'],
  ['Origen (Inception)', 'Christopher Nolan'],
  ['Interstellar', 'Christopher Nolan'],
  ['Oppenheimer', 'Christopher Nolan'],
  ['Parásitos', 'Bong Joon-ho'],
  ['Titanic', 'James Cameron'],
  ['Avatar', 'James Cameron'],
  ['El viaje de Chihiro', 'Hayao Miyazaki'],
  ['Mi vecino Totoro', 'Hayao Miyazaki'],
  ['Psicosis', 'Alfred Hitchcock'],
  ['Vértigo', 'Alfred Hitchcock'],
  ['Taxi Driver', 'Martin Scorsese'],
  ['Buenos muchachos', 'Martin Scorsese'],
  ['El laberinto del fauno', 'Guillermo del Toro'],
  ['Roma', 'Alfonso Cuarón'],
  ['Birdman', 'Alejandro González Iñárritu'],
  ['Todo sobre mi madre', 'Pedro Almodóvar'],
  ['El secreto de sus ojos', 'Juan José Campanella'],
  ['Relatos salvajes', 'Damián Szifron'],
  ['Ciudad de Dios', 'Fernando Meirelles'],
  ['Cinema Paradiso', 'Giuseppe Tornatore'],
  ['La vida es bella', 'Roberto Benigni'],
  ['Amélie', 'Jean-Pierre Jeunet'],
  ['Blade Runner', 'Ridley Scott'],
  ['Gladiador', 'Ridley Scott'],
  ['El club de la pelea', 'David Fincher'],
  ['El silencio de los inocentes', 'Jonathan Demme'],
  ['Forrest Gump', 'Robert Zemeckis'],
  ['Volver al futuro', 'Robert Zemeckis'],
  ['El gran hotel Budapest', 'Wes Anderson'],
  ['Whiplash', 'Damien Chazelle'],
  ['La La Land', 'Damien Chazelle'],
  ['Los siete samuráis', 'Akira Kurosawa'],
  ['La dolce vita', 'Federico Fellini'],
  ['Mad Max: Furia en el camino', 'George Miller'],
];

const INVENTIONS: Array<[string, string]> = [
  ['la imprenta de tipos móviles moderna', 'Johannes Gutenberg'],
  ['la bombilla incandescente comercial', 'Thomas Alva Edison'],
  ['el teléfono patentado en 1876', 'Alexander Graham Bell'],
  ['la corriente alterna polifásica', 'Nikola Tesla'],
  ['la World Wide Web (WWW)', 'Tim Berners-Lee'],
  ['la penicilina', 'Alexander Fleming'],
  ['la vacuna contra la rabia', 'Louis Pasteur'],
  ['la vacuna contra la viruela', 'Edward Jenner'],
  ['los rayos X', 'Wilhelm Conrad Röntgen'],
  ['la dinamita', 'Alfred Nobel'],
  ['el telégrafo y el código de puntos y rayas', 'Samuel Morse'],
  ['la máquina de vapor mejorada con condensador', 'James Watt'],
  ['el sistema de lectura táctil para personas ciegas', 'Louis Braille'],
  ['el avión propulsado controlado en 1903', 'Los hermanos Wright'],
  ['la radio de larga distancia', 'Guglielmo Marconi'],
  ['el cinematógrafo', 'Los hermanos Lumière'],
  ['el pararrayos', 'Benjamin Franklin'],
  ['el telescopio astronómico perfeccionado', 'Galileo Galilei'],
  ['la pila eléctrica', 'Alessandro Volta'],
  ['el microscopio simple de alta precisión', 'Anton van Leeuwenhoek'],
  ['el primer programa informático para la máquina analítica', 'Ada Lovelace'],
  ['el concepto de máquina universal de computación', 'Alan Turing'],
  ['la teoría de la relatividad general', 'Albert Einstein'],
  ['la teoría de la evolución por selección natural', 'Charles Darwin'],
  ['las leyes de la herencia genética', 'Gregor Mendel'],
  ['la tabla periódica de los elementos', 'Dmitri Mendeléyev'],
  ['el aislamiento del polonio y el radio', 'Marie Curie'],
  ['las leyes del movimiento y la gravitación universal', 'Isaac Newton'],
  ['el estetoscopio', 'René Laënnec'],
  ['el termómetro de mercurio con escala propia', 'Daniel Gabriel Fahrenheit'],
];

const LANDMARKS: Array<[string, string]> = [
  ['Machu Picchu', 'Perú'],
  ['Chichén Itzá', 'México'],
  ['El Cristo Redentor', 'Brasil'],
  ['La Torre Eiffel', 'Francia'],
  ['El Coliseo', 'Italia'],
  ['La Sagrada Familia', 'España'],
  ['La Alhambra', 'España'],
  ['La Acrópolis de Atenas', 'Grecia'],
  ['El Taj Mahal', 'India'],
  ['La Gran Muralla', 'China'],
  ['Petra', 'Jordania'],
  ['Las Pirámides de Guiza', 'Egipto'],
  ['Angkor Wat', 'Camboya'],
  ['La Ópera de Sídney', 'Australia'],
  ['El Monte Fuji', 'Japón'],
  ['Stonehenge', 'Reino Unido'],
  ['La Puerta de Brandeburgo', 'Alemania'],
  ['Santa Sofía (Hagia Sophia)', 'Turquía'],
  ['El Burj Khalifa', 'Emiratos Árabes Unidos'],
  ['La Estatua de la Libertad', 'Estados Unidos'],
  ['El Salar de Uyuni', 'Bolivia'],
  ['Las Cataratas del Iguazú', 'Argentina y Brasil'],
  ['La Ciudad Perdida (Teyuna)', 'Colombia'],
  ['Los moáis de Isla de Pascua', 'Chile'],
  ['El Canal de Panamá', 'Panamá'],
  ['El Palacio de Neuschwanstein', 'Alemania'],
  ['El Kremlin y la Plaza Roja', 'Rusia'],
  ['El Templo de Karnak', 'Egipto'],
  ['Las Torres Petronas', 'Malasia'],
  ['El Parque Nacional Tikal', 'Guatemala'],
];

const MYTHOLOGY: Array<[string, string]> = [
  ['el dios griego del cielo y del rayo', 'Zeus'],
  ['el dios griego de los mares y terremotos', 'Poseidón'],
  ['el dios griego del inframundo', 'Hades'],
  ['la diosa griega de la sabiduría y la estrategia', 'Atenea'],
  ['la diosa griega del amor y la belleza', 'Afrodita'],
  ['el dios griego de la guerra', 'Ares'],
  ['el dios griego del sol, la música y la profecía', 'Apolo'],
  ['la diosa griega de la caza y la luna', 'Artemisa'],
  ['el mensajero alado de los dioses griegos', 'Hermes'],
  ['el dios griego del vino y el teatro', 'Dioniso'],
  ['el dios griego de la forja y el fuego', 'Hefesto'],
  ['la diosa griega de la agricultura', 'Deméter'],
  ['el padre de los dioses en la mitología nórdica', 'Odín'],
  ['el dios nórdico del trueno que porta el martillo Mjölnir', 'Thor'],
  ['el dios nórdico del engaño y las travesuras', 'Loki'],
  ['la diosa nórdica del amor y la fertilidad', 'Freyja'],
  ['el dios egipcio del sol con cabeza de halcón', 'Ra'],
  ['el dios egipcio de la momificación con cabeza de chacal', 'Anubis'],
  ['el dios egipcio de la resurrección y el más allá', 'Osiris'],
  ['la diosa egipcia de la magia y la maternidad', 'Isis'],
  ['la serpiente emplumada de la mitología mesoamericana', 'Quetzalcóatl'],
  ['el dios inca del sol', 'Inti'],
  ['la diosa andina de la madre tierra', 'Pachamama'],
  ['el equivalente romano de Zeus', 'Júpiter'],
  ['el equivalente romano de Ares', 'Marte'],
  ['el equivalente romano de Afrodita', 'Venus'],
  ['el equivalente romano de Poseidón', 'Neptuno'],
  ['el equivalente romano de Hermes', 'Mercurio'],
];

const GASTRONOMY: Array<[string, string]> = [
  ['el ceviche clásico de pescado con limón y ají', 'Perú'],
  ['la bandeja paisa y el ajiaco santafereño', 'Colombia'],
  ['los tacos al pastor y el mole poblano', 'México'],
  ['la paella valenciana y el gazpacho', 'España'],
  ['la pizza napolitana y el risotto', 'Italia'],
  ['el sushi y el ramen', 'Japón'],
  ['el kimchi y el bibimbap', 'Corea del Sur'],
  ['el pad thai', 'Tailandia'],
  ['el pho (sopa aromática de fideos)', 'Vietnam'],
  ['la feijoada', 'Brasil'],
  ['el asado rioplatense y el dulce de leche', 'Argentina'],
  ['las pupusas', 'El Salvador'],
  ['el gallo pinto', 'Costa Rica'],
  ['la ropa vieja', 'Cuba'],
  ['el mofongo', 'Puerto Rico'],
  ['las arepas de pabellón criollo', 'Venezuela'],
  ['el encebollado', 'Ecuador'],
  ['la salteña y el pique macho', 'Bolivia'],
  ['el pastel de choclo', 'Chile'],
  ['la chipa y la sopa paraguaya', 'Paraguay'],
  ['el chivito', 'Uruguay'],
  ['el croissant y la ratatouille', 'Francia'],
  ['el gulash', 'Hungría'],
  ['la moussaka', 'Grecia'],
  ['el hummus y el falafel', 'Medio Oriente'],
  ['el curry tikka masala y el biryani', 'India'],
  ['el cuscús y el tajín', 'Marruecos'],
  ['la fondue de queso', 'Suiza'],
  ['el poutine', 'Canadá'],
  ['el fish and chips', 'Reino Unido'],
];

const MUSIC_COMPOSERS: Array<[string, string]> = [
  ['la Novena Sinfonía y Para Elisa', 'Ludwig van Beethoven'],
  ['La flauta mágica y Réquiem', 'Wolfgang Amadeus Mozart'],
  ['Las cuatro estaciones', 'Antonio Vivaldi'],
  ['El lago de los cisnes y El cascanueces', 'Piotr Ilich Chaikovski'],
  ['los Conciertos de Brandeburgo', 'Johann Sebastian Bach'],
  ['los Nocturnos para piano', 'Frédéric Chopin'],
  ['la ópera Carmen', 'Georges Bizet'],
  ['la ópera La traviata', 'Giuseppe Verdi'],
  ['la ópera Turandot', 'Giacomo Puccini'],
  ['El bolero', 'Maurice Ravel'],
  ['Claro de luna (Suite bergamasque)', 'Claude Debussy'],
  ['La cabalgata de las valquirias', 'Richard Wagner'],
  ['El Danubio azul', 'Johann Strauss II'],
  ['Carmina Burana', 'Carl Orff'],
  ['Libertango', 'Ástor Piazzolla'],
  ['la banda sonora de Star Wars y Parque Jurásico', 'John Williams'],
  ['la banda sonora de Interstellar y El Rey León', 'Hans Zimmer'],
  ['la banda sonora de El bueno, el malo y el feo', 'Ennio Morricone'],
  ['el álbum Thriller', 'Michael Jackson'],
  ['el álbum Abbey Road', 'The Beatles'],
  ['el álbum The Dark Side of the Moon', 'Pink Floyd'],
  ['la canción Bohemian Rhapsody', 'Queen'],
  ['el álbum Soda Stereo / Canción Animal', 'Soda Stereo'],
  ['la canción La Bamba (versión rock de 1958)', 'Ritchie Valens'],
  ['la canción Despacito', 'Luis Fonsi'],
];

const ASTRONOMY_PLANETS: Array<[string, string]> = [
  ['el planeta más cercano al Sol', 'Mercurio'],
  ['el planeta más caliente del sistema solar por su atmósfera densa', 'Venus'],
  ['el planeta conocido como el planeta rojo', 'Marte'],
  ['el planeta más grande del sistema solar', 'Júpiter'],
  ['el planeta famoso por su extenso sistema de anillos brillantes', 'Saturno'],
  ['el gigante helado que rota casi acostado sobre su eje', 'Urano'],
  ['el planeta más lejano del Sol en el sistema solar', 'Neptuno'],
  ['la luna más grande de Saturno', 'Titán'],
  ['la luna más grande de Júpiter y del sistema solar', 'Ganimedes'],
  ['la luna volcánicamente más activa del sistema solar', 'Ío'],
  ['la galaxia espiral grande más cercana a la Vía Láctea', 'Andrómeda'],
  ['la estrella más cercana a la Tierra después del Sol', 'Próxima Centauri'],
  ['el planeta enano más famoso del cinturón de Kuiper', 'Plutón'],
  ['el cometa periódico visible aproximadamente cada 76 años', 'Cometa Halley'],
  ['el monte volcánico más alto del sistema solar (en Marte)', 'Monte Olimpo'],
];

const HISTORY_YEARS: Array<[string, string]> = [
  ['la llegada de Cristóbal Colón a América', '1492'],
  ['el inicio de la Revolución Francesa', '1789'],
  ['el inicio de la Primera Guerra Mundial', '1914'],
  ['el fin de la Segunda Guerra Mundial', '1945'],
  ['la llegada del ser humano a la Luna (Apolo 11)', '1969'],
  ['la caída del Muro de Berlín', '1989'],
  ['el hundimiento del Titanic', '1912'],
  ['la firma de la Declaración de Independencia de Estados Unidos', '1776'],
  ['la invención de la World Wide Web por Tim Berners-Lee', '1989'],
  ['el lanzamiento del primer satélite artificial Sputnik 1', '1957'],
  ['la abolición del apartheid y elección de Nelson Mandela', '1994'],
  ['la Batalla de Boyacá que selló la independencia de Colombia', '1819'],
  ['la publicación de El origen de las especies de Darwin', '1859'],
  ['el descubrimiento de la estructura del ADN por Watson, Crick y Franklin', '1953'],
  ['la fundación de la Organización de las Naciones Unidas (ONU)', '1945'],
  ['la adopción de la moneda euro en billetes y monedas', '2002'],
  ['el inicio de la Guerra Civil Española', '1936'],
  ['la Revolución Rusa de Octubre', '1917'],
  ['el primer vuelo de los hermanos Wright', '1903'],
  ['la caída de Constantinopla', '1453'],
];

const SPORTS_FACTS: Array<[string, string]> = [
  ['el país con más Copas Mundiales de Fútbol masculino (5)', 'Brasil'],
  ['la selección campeona del Mundial de Fútbol Catar 2022', 'Argentina'],
  ['el deporte en el que se juega el torneo de Wimbledon', 'Tenis'],
  ['el deporte donde se disputa el Tour de Francia', 'Ciclismo'],
  ['el número de jugadores en cancha por equipo en baloncesto', '5'],
  ['el número de jugadores por equipo en un partido de voleibol', '6'],
  ['la distancia aproximada de una maratón olímpica', '42,195 km'],
  ['el país donde nacieron los Juegos Olímpicos antiguos', 'Grecia'],
  ['el atleta jamaicano poseedor del récord mundial de 100 metros planos', 'Usain Bolt'],
  ['el nadador estadounidense con más medallas olímpicas de la historia', 'Michael Phelps'],
  ['el tenista español apodado el Rey de la Tierra Batida', 'Rafael Nadal'],
  ['la ciudad sede de los Juegos Olímpicos de 2024', 'París'],
  ['el máximo organismo rector del fútbol mundial', 'FIFA'],
  ['el deporte en el que se anota un "home run"', 'Béisbol'],
  ['el deporte en el que se realiza un "touchdown"', 'Fútbol americano'],
  ['el arte marcial japonés cuyo nombre significa "camino de la suavidad"', 'Judo'],
  ['el puntaje de un tiro libre encestado en baloncesto', '1 punto'],
  ['el número de casillas que tiene un tablero de ajedrez', '64'],
];

const BIOLOGY_HUMAN: Array<[string, string]> = [
  ['el órgano más grande del cuerpo humano', 'La piel'],
  ['el hueso más largo del cuerpo humano', 'El fémur'],
  ['el músculo más fuerte en proporción a su tamaño (masticación)', 'El masetero'],
  ['el órgano encargado de bombear la sangre por todo el cuerpo', 'El corazón'],
  ['el órgano que produce la insulina', 'El páncreas'],
  ['el órgano principal responsable de filtrar la sangre y producir orina', 'Los riñones'],
  ['la proteína de los glóbulos rojos que transporta el oxígeno', 'La hemoglobina'],
  ['la molécula que almacena la información genética en las células', 'El ADN'],
  ['el proceso por el cual las plantas convierten luz solar en energía', 'La fotosíntesis'],
  ['el pigmento verde que permite la fotosíntesis en las plantas', 'La clorofila'],
  ['la unidad estructural y funcional básica de todos los seres vivos', 'La célula'],
  ['el orgánulo celular conocido como la central energética de la célula', 'La mitocondria'],
  ['el número aproximado de huesos en un cuerpo humano adulto', '206'],
  ['el animal terrestre más rápido del planeta', 'El guepardo'],
  ['el mamífero más grande que ha existido en la Tierra', 'La ballena azul'],
  ['el único mamífero capaz de volar de forma sostenida', 'El murciélago'],
  ['el ave más rápida en picada del mundo', 'El halcón peregrino'],
  ['la vitamina que el cuerpo humano sintetiza con la exposición solar', 'Vitamina D'],
  ['el grupo sanguíneo considerado donante universal de glóbulos rojos', 'O negativo'],
  ['el gas que los humanos inhalamos para la respiración celular', 'Oxígeno'],
];

const RIVERS_GEO: Array<[string, string]> = [
  ['el río más caudaloso del mundo', 'Amazonas'],
  ['el río más largo de África', 'Nilo'],
  ['el río que atraviesa París', 'Sena'],
  ['el río que atraviesa Londres', 'Támesis'],
  ['el río más largo de Europa', 'Volga'],
  ['el río más largo de China y Asia', 'Yangtsé'],
  ['el río principal de Colombia que desemboca en el Caribe', 'Magdalena'],
  ['el río que atraviesa Roma', 'Tíber'],
  ['la cordillera más larga del mundo', 'Los Andes'],
  ['la montaña más alta del planeta sobre el nivel del mar', 'Monte Everest'],
  ['el desierto cálido más grande del mundo', 'Sahara'],
  ['el océano más grande y profundo de la Tierra', 'Océano Pacífico'],
  ['el lago de agua dulce más profundo del mundo (en Rusia)', 'Lago Baikal'],
  ['el lago navegable más alto del mundo', 'Lago Titicaca'],
  ['la isla más grande del planeta (no continental)', 'Groenlandia'],
  ['el estrecho que separa Europa de África', 'Estrecho de Gibraltar'],
  ['la península donde se ubican España y Portugal', 'Península ibérica'],
  ['el país con más husos horarios incluyendo territorios de ultramar', 'Francia'],
  ['el país más pequeño del mundo por superficie', 'Ciudad del Vaticano'],
  ['el país más grande del mundo por superficie', 'Rusia'],
];

export function buildStructuredTriviaItems(): RawTriviaItem[] {
  const items: RawTriviaItem[] = [];

  // 1. Capitals (Both directions = 200 questions)
  const allCapitals = CAPITALS.map(([, cap]) => cap);
  const allCountries = CAPITALS.map(([country]) => country);
  CAPITALS.forEach(([country, capital]) => {
    items.push({
      category: 'Geografía',
      question: `¿Cuál es la capital de ${country}?`,
      answer: capital,
      distractors: pickDistractors(allCapitals, capital, `cap-${country}`),
    });
    items.push({
      category: 'Geografía',
      question: `¿De qué país es capital la ciudad de ${capital}?`,
      answer: country,
      distractors: pickDistractors(allCountries, country, `ctry-${capital}`),
    });
  });

  // 2. Currencies (45 questions)
  const allCurrencies = CURRENCIES.map(([, cur]) => cur);
  CURRENCIES.forEach(([country, currency]) => {
    items.push({
      category: 'Cultura Mundial',
      question: `¿Cuál es la moneda oficial de ${country}?`,
      answer: currency,
      distractors: pickDistractors(allCurrencies, currency, `cur-${country}`),
    });
  });

  // 3. Chemical Elements (Symbol + Atomic number = 88 questions)
  const allSymbols = ELEMENTS.map(([, sym]) => sym);
  const allElemNames = ELEMENTS.map(([name]) => name);
  ELEMENTS.forEach(([name, symbol, atomic]) => {
    items.push({
      category: 'Ciencia',
      question: `¿Cuál es el símbolo químico del elemento ${name}?`,
      answer: symbol,
      distractors: pickDistractors(allSymbols, symbol, `sym-${name}`),
    });
    items.push({
      category: 'Ciencia',
      question: `¿Qué elemento químico tiene el símbolo "${symbol}" y número atómico ${atomic}?`,
      answer: name,
      distractors: pickDistractors(allElemNames, name, `el-${symbol}`),
    });
  });

  // 4. Literature (60 questions)
  const allAuthors = LITERATURE.map(([, author]) => author);
  LITERATURE.forEach(([work, author]) => {
    items.push({
      category: 'Literatura',
      question: `¿Quién escribió la obra "${work}"?`,
      answer: author,
      distractors: pickDistractors(allAuthors, author, `lit-${work}`),
    });
  });

  // 5. Artworks (35 questions)
  const allArtists = ARTWORKS.map(([, artist]) => artist);
  ARTWORKS.forEach(([work, artist]) => {
    items.push({
      category: 'Arte',
      question: `¿Qué artista creó "${work}"?`,
      answer: artist,
      distractors: pickDistractors(allArtists, artist, `art-${work}`),
    });
  });

  // 6. Cinema (40 questions)
  const allDirectors = CINEMA_DIRECTORS.map(([, dir]) => dir);
  CINEMA_DIRECTORS.forEach(([film, director]) => {
    items.push({
      category: 'Cine',
      question: `¿Quién dirigió la película "${film}"?`,
      answer: director,
      distractors: pickDistractors(allDirectors, director, `film-${film}`),
    });
  });

  // 7. Inventions & Science Pioneers (30 questions)
  const allInventors = INVENTIONS.map(([, inv]) => inv);
  INVENTIONS.forEach(([invention, inventor]) => {
    items.push({
      category: 'Ciencia e Inventos',
      question: `¿A quién se atribuye principalmente ${invention}?`,
      answer: inventor,
      distractors: pickDistractors(allInventors, inventor, `inv-${invention}`),
    });
  });

  // 8. Landmarks (30 questions)
  const landmarkCountries = LANDMARKS.map(([, place]) => place);
  LANDMARKS.forEach(([landmark, place]) => {
    items.push({
      category: 'Maravillas del Mundo',
      question: `¿En qué país o región se encuentra ${landmark}?`,
      answer: place,
      distractors: pickDistractors(landmarkCountries, place, `lm-${landmark}`),
    });
  });

  // 9. Mythology (28 questions)
  const allDeities = MYTHOLOGY.map(([, deity]) => deity);
  MYTHOLOGY.forEach(([desc, deity]) => {
    items.push({
      category: 'Mitología',
      question: `¿Quién es ${desc}?`,
      answer: deity,
      distractors: pickDistractors(allDeities, deity, `myth-${deity}`),
    });
  });

  // 10. Gastronomy (30 questions)
  const allGastroPlaces = GASTRONOMY.map(([, place]) => place);
  GASTRONOMY.forEach(([dish, place]) => {
    items.push({
      category: 'Gastronomía',
      question: `¿De qué país o región es tradicional ${dish}?`,
      answer: place,
      distractors: pickDistractors(allGastroPlaces, place, `gas-${dish}`),
    });
  });

  // 11. Music & Composers (25 questions)
  const allMusicians = MUSIC_COMPOSERS.map(([, m]) => m);
  MUSIC_COMPOSERS.forEach(([work, musician]) => {
    items.push({
      category: 'Música',
      question: `¿Quién compuso o interpretó originalmente ${work}?`,
      answer: musician,
      distractors: pickDistractors(allMusicians, musician, `mus-${work}`),
    });
  });

  // 12. Astronomy (15 questions)
  const allBodies = ASTRONOMY_PLANETS.map(([, b]) => b);
  ASTRONOMY_PLANETS.forEach(([desc, body]) => {
    items.push({
      category: 'Astronomía',
      question: `¿Cuál es ${desc}?`,
      answer: body,
      distractors: pickDistractors(allBodies, body, `ast-${body}`),
    });
  });

  // 13. History dates (20 questions)
  const allYears = Array.from(
    new Set([
      ...HISTORY_YEARS.map(([, y]) => y),
      '1519',
      '1605',
      '1810',
      '1821',
      '1898',
      '1929',
      '1939',
      '1961',
      '1975',
      '1991',
    ])
  );
  HISTORY_YEARS.forEach(([event, year]) => {
    items.push({
      category: 'Historia',
      question: `¿En qué año ocurrió ${event}?`,
      answer: year,
      distractors: pickDistractors(allYears, year, `hist-${event}`),
    });
  });

  // 14. Sports (18 questions)
  const allSportsAns = SPORTS_FACTS.map(([, a]) => a);
  SPORTS_FACTS.forEach(([desc, ans]) => {
    items.push({
      category: 'Deportes',
      question: `¿Cuál es ${desc}?`,
      answer: ans,
      distractors: pickDistractors(allSportsAns, ans, `sp-${desc}`),
    });
  });

  // 15. Biology & Nature (20 questions)
  const allBioAns = BIOLOGY_HUMAN.map(([, a]) => a);
  BIOLOGY_HUMAN.forEach(([desc, ans]) => {
    items.push({
      category: 'Biología',
      question: `¿Cuál es ${desc}?`,
      answer: ans,
      distractors: pickDistractors(allBioAns, ans, `bio-${desc}`),
    });
  });

  // 16. World Geography Features (20 questions)
  const allGeoAns = RIVERS_GEO.map(([, a]) => a);
  RIVERS_GEO.forEach(([desc, ans]) => {
    items.push({
      category: 'Geografía',
      question: `¿Cuál es ${desc}?`,
      answer: ans,
      distractors: pickDistractors(allGeoAns, ans, `geo-${desc}`),
    });
  });

  return items;
}

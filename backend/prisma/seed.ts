import bcrypt from 'bcrypt';
import { prisma } from '../src/config/database.js';

async function main() {
  const passwordHash = await bcrypt.hash('demo1234', 12);

  const user = await prisma.user.upsert({
    where: { email: 'demo@moviesbox.com' },
    update: {},
    create: {
      email: 'demo@moviesbox.com',
      name: 'Demo User',
      passwordHash,
    },
  });

  const existingMovies = await prisma.movie.count({
    where: { userID: user.id },
  });

  if (existingMovies === 0) {
    await prisma.movie.createMany({
      data: [
        {
          title: 'The Godfather',
          director: 'Francis Ford Coppola',
          releaseYear: 1972,
          genre: 'Crime',
          description: 'The aging patriarch of an organized crime dynasty transfers control to his reluctant son.',
          watched: true,
          rating: 9.5,
          userID: user.id,
        },
        {
          title: 'Interstellar',
          director: 'Christopher Nolan',
          releaseYear: 2014,
          genre: 'Sci-Fi',
          description: 'A team of explorers travel through a wormhole in space to ensure humanity’s survival.',
          watched: true,
          rating: 9.0,
          userID: user.id,
        },
        {
          title: 'Dune: Part Two',
          director: 'Denis Villeneuve',
          releaseYear: 2024,
          genre: 'Sci-Fi',
          description: 'Paul Atreides unites with the Fremen while seeking revenge against the conspirators.',
          watched: false,
          rating: null,
          userID: user.id,
        },
      ],
    });
  }

  console.log('Seed completed: demo@moviesbox.com / demo1234');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
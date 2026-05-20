import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { UserSchema } from '../modules/user/user.entity.js';
import { TagSchema } from '../modules/article/tag.entity.js';

export class TestSeeder extends Seeder {

  async run(em: EntityManager): Promise<void> {
    const tag1 = em.create(TagSchema, { name: 'foo1' });
    const tag2 = em.create(TagSchema, { name: 'foo2' });
    const tag3 = em.create(TagSchema, { name: 'foo3' });

    const author = em.create(UserSchema, {
      fullName: 'Foo Bar',
      email: 'foo@bar.com',
      password: 'password123',
      articles: [
        {
          title: 'title 1/3',
          description: 'desc 1/3',
          text: 'text text text 1/3',
          tags: [tag1, tag2],
        },
        {
          title: 'title 2/3',
          description: 'desc 2/3',
          text: 'text text text 2/3',
          tags: [tag2],
        },
        {
          title: 'title 3/3',
          description: 'desc 3/3',
          text: 'text text text 3/3',
          tags: [tag2, tag3],
        },
      ],
    });

    em.assign(author.articles[0], {
      comments: [
        { author, text: `random comment ${Math.random()}` },
        { author, text: `random comment ${Math.random()}` },
      ],
    });

    em.assign(author.articles[1], {
      comments: [
        { author, text: `random comment ${Math.random()}` },
      ],
    });

    em.assign(author.articles[2], {
      comments: [
        { author, text: `random comment ${Math.random()}` },
        { author, text: `random comment ${Math.random()}` },
        { author, text: `random comment ${Math.random()}` },
      ],
    });
  }

}

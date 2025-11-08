import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

// export interface BookEntity {
//   id: number;
//   title: string;
//   author: string;
//   year: number;
//   createdAt: Date;
// }

@Entity('books')
export class BookEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  author: string;

  @Column()
  year: number;

  @CreateDateColumn()
  createdAt: Date;
}

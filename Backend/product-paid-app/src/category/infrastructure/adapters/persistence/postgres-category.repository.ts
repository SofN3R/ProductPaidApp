import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UUID } from '../../../../shared/domain/vo/primitives.vo';
import type { CategoryRepositoryPort } from '../../../application/ports/category-repository.port';
import { CategoryEntity } from '../../../domain/entities/category.entity';
import { CategoryOrmEntity } from './category.orm-entity';

@Injectable()
export class PostgresCategoryRepository implements CategoryRepositoryPort {
  constructor(
    @InjectRepository(CategoryOrmEntity)
    private readonly repository: Repository<CategoryOrmEntity>,
  ) {}

  async findAll(): Promise<CategoryEntity[]> {
    const rows = await this.repository.find({ order: { name: 'ASC' } });
    return rows.map((row) => new CategoryEntity(new UUID(row.id), row.name, row.code));
  }
}


import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller';
import { UserService } from './user.service';

describe('UserController', () => {
  let controller: UserController;

  const userServiceMock = {
    createUser: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        {
          provide: UserService,
          useValue: userServiceMock,
        },
      ],
    }).compile();

    controller = module.get<UserController>(UserController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate createUser to UserService', async () => {
    const dto = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'Password123',
      role: 'KASIR',
    };

    const expected = {
      status: 'success',
      data: { id: 1, name: dto.name },
    };

    userServiceMock.createUser.mockResolvedValue(expected);

    await expect(controller.createUser(dto)).resolves.toEqual(expected);

    expect(userServiceMock.createUser).toHaveBeenCalledWith(
      dto.name,
      dto.email,
      dto.password,
      dto.role,
    );
  });
});

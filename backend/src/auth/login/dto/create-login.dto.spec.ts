import { validate } from 'class-validator';
import { CreateLoginDto } from './create-login.dto';

describe('CreateLoginDto', () => {
  it('requires a non-blank name', async () => {
    const dto = Object.assign(new CreateLoginDto(), {
      email: 'person@example.com',
      password: 'strong-password',
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('name');
  });
});

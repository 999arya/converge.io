import { reddit } from '@devvit/web/server';

export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: 'Converge — find the hidden Reddit connection',
    sendreplies: true,
  });
};

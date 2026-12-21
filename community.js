const $ = id => document.getElementById(id);

let filter = '';

const labels = {
  prayer: 'Prayer Request',
  testimony: 'Testimony',
  bible: 'Bible Study',
  fellowship: 'Fellowship'
}; 

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin', 
    ...options
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      'Invalid server response. HTTP ' + response.status
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error || 'Request failed. HTTP ' + response.status
    );
  }

  return data;
}

function node(tag, text, cls) {
  const el = document.createElement(tag);

  if (text !== undefined) {
    el.textContent = text;
  }

  if (cls) {
    el.className = cls;
  }

  return el;
}

function say(message) {
  $('notice').textContent = message;
}

async function load() {
  try {
    const path = '/api/community/posts' +
      (filter
        ? '?category=' + encodeURIComponent(filter)
        : '');

    const data = await api(path);

    const posts = $('posts');

    posts.replaceChildren();

    if (!Array.isArray(data.posts)) {
      throw new Error('Invalid community posts response.');
    }

    if (!data.posts.length) {
      posts.append(
        node('p', 'No approved discussions yet.')
      );
      return;
    }

    for (const p of data.posts) {
      const article = node('article');

      article.append(
        node(
          'p',
          (labels[p.category] || p.category) +
          ' · ' + p.author +
          ' · ' + p.created_at,
          'muted'
        ),
        node('h3', p.title),
        node('p', p.body)
      );

      const button = node(
        'button',
        'Show replies (' + (p.replies ?? 0) + ')'
      );

      button.type = 'button';

      const box = node('div');

      article.append(button, box);

      button.onclick = async () => {
        box.replaceChildren();

        try {
          const data = await api(
            '/api/community/comments?post=' +
            encodeURIComponent(p.id)
          );

          if (!Array.isArray(data.comments)) {
            throw new Error('Invalid comments response.');
          }

          for (const c of data.comments) {
            const comment = node('div');

            comment.append(
              node(
                'p',
                c.author + ' · ' + c.created_at,
                'muted'
              ),
              node('p', c.body)
            );

            box.append(comment);
          }

          const form = node('form');
          const input = node('textarea');

          input.maxLength = 1500;
          input.required = true;
          input.placeholder = 'Write a respectful reply';

          const send = node(
            'button',
            'Submit reply',
            'button'
          );

          send.type = 'submit';

          form.append(input, send);

          form.onsubmit = async e => {
            e.preventDefault();

            const body = input.value.trim();

            if (!body) {
              say('Please enter your reply.');
              return;
            }

            send.disabled = true;

            try {
              await api('/api/community/comments', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                  post: p.id,
                  body: body
                })
              });

              form.reset();

              say(
                'Your reply has been submitted for admin approval.'
              );

            } catch (error) {
              say(error.message);
            } finally {
              send.disabled = false;
            }
          };

          box.append(form);

        } catch (error) {
          say(error.message);
        }
      };

      posts.append(article);
    }

  } catch (error) {
    say(error.message);
  }
}

$('filters').addEventListener('click', e => {
  if (e.target.matches('button')) {
    filter = e.target.dataset.category || '';
    load();
  }
});

$('new-post').onsubmit = async e => {
  e.preventDefault();

  const form = e.target;
  const button = form.querySelector(
    'button[type="submit"]'
  );

  const category = $('category').value;
  const title = $('title').value.trim();
  const body = $('body').value.trim();

  if (!title || !body) {
    say('Please complete all required fields.');
    return;
  }

  button.disabled = true;

  try {
    await api('/api/community/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        category: category,
        title: title,
        body: body
      })
    });

    form.reset();

    say(
      'Your discussion has been submitted successfully and is awaiting admin approval.'
    );

    filter = '';

    await load();

  } catch (error) {
    say(error.message);
  } finally {
    button.disabled = false;
  }
};

(async () => {
  try {
    const user = await api('/api/me');

    $('member-area').classList.remove('hidden');
    $('visitor-area').classList.add('hidden');

    say('Welcome, ' + (user.name || 'Member') + '!');

    await load();

  } catch (error) {
    $('member-area').classList.add('hidden');
    $('visitor-area').classList.remove('hidden');

    say(
      'Welcome! Register for free or sign in to participate.'
    );
  }
})();

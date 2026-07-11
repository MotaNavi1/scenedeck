/**
 * Пока applyingRemoteUpdate === true, useAutoPublish не публикует изменения
 * обратно в Firebase — иначе данные, только что полученные от коллеги
 * (стримера или модератора), тут же отправлялись бы обратно, создавая
 * лишний трафик (а для больших изображений — ощутимо лишний).
 */
export let applyingRemoteUpdate = false;

export function withRemoteUpdate(fn: () => void) {
  applyingRemoteUpdate = true;
  try {
    fn();
  } finally {
    applyingRemoteUpdate = false;
  }
}

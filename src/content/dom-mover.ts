export interface MovedNodeRecord {
  node: Node;
  anchor: Comment;
  originalParent: ParentNode;
}

export function moveToPip(pipWindow: Window, node: Node, container: ParentNode): MovedNodeRecord {
  const parent = node.parentNode;
  if (!parent) {
    throw new Error('moveToPip: node has no parent');
  }
  const anchor = document.createComment('youtube-pip-anchor');
  parent.insertBefore(anchor, node);
  container.appendChild(pipWindow.document.adoptNode(node));
  return { node, anchor, originalParent: parent };
}

export function restoreFromPip(record: MovedNodeRecord): void {
  const { node, anchor, originalParent } = record;
  try {
    document.adoptNode(node);
    if (anchor.parentNode) {
      anchor.parentNode.insertBefore(node, anchor);
      anchor.remove();
    } else if (originalParent.isConnected) {
      originalParent.appendChild(node);
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[youtube-pip] restore failed', err);
  }
}

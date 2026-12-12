import { Icon } from "./ui";
import PostCard from "./PostCard";

export default function PostModal({ post, me, onClose, onDeleted }) {
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-body" onClick={(e) => e.stopPropagation()}>
        <button className="btn tonal small close" onClick={onClose}><Icon n="close" /> Close</button>
        <PostCard post={post} me={me} startOpen onDeleted={onDeleted} />
      </div>
    </div>
  );
}

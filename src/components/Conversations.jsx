import React from "react";
import SearchBar from "./SearchBar";
import avatar from "../assets/images/avatar.png";
import { fetchPersonalConversations } from "../api";
import { getFormatedDate } from "../utils";

export default function Conversations({
  selectConversation,
  currentConversation
}) {
  const [conversations, setConversations] = React.useState({
    data: [],
    loading: true
  });

  React.useEffect(
    () =>
      fetchPersonalConversations(
        items => setConversations({ data: items, loading: false }),
        error => {
          setConversations({ data: [], loading: false });
          alert(error);
        }
      ),
    []
  );

  return (
    <div className="inbox_people">
      <div className="headind_srch">
        <div className="recent_heading">
          <h4>Recent</h4>
        </div>
        <SearchBar />
      </div>
      <div className="inbox_chat">
        {conversations.data.map(conversation => (
          <div
            key={conversation.id}
            onClick={() => selectConversation(conversation)}
            className={`chat_list ${
              currentConversation === conversation ? "active_chat" : ""
            }`}
          >
            <div className="chat_people">
              <div className="chat_img">
                {conversation.avatar ? (
                  <img src={conversation.avatar} alt={conversation.name} />
                ) : (
                  <img src={avatar} alt={conversation.name} />
                )}
              </div>
              <div className="chat_ib">
                <h5>
                  {conversation.name}
                  <span className="chat_date">
                    {conversation.lastTimestamp &&
                      getFormatedDate(conversation.lastTimestamp)}
                  </span>
                </h5>
                <p>{conversation.lastMessage}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

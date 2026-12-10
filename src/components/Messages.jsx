import React from "react";
import { fetchMessages } from "../api";
import { getFormatedDate, getFormatedTime } from "../utils";
import avatar from "../assets/images/avatar.png";

export default function Messages({ conversation }) {
  const [messages, setMessages] = React.useState({ data: [], loading: true });
  const [message, setMessage] = React.useState({ text: "", sending: false });

  React.useEffect(
    () =>
      fetchMessages(
        conversation,
        items => setMessages({ data: items, loading: false }),
        error => {
          setMessages({ data: [], loading: false });
          alert(error);
        }
      ),
    [conversation]
  );

  return (
    <div className="mesgs">
      <div className="msg_history">
        {messages.data.map(item =>
          item.my ? (
            <div key={item.id} className="outgoing_msg">
              <div className="sent_msg">
                <p>{item.text}</p>
                <span className="time_date">{`${getFormatedTime(
                  item.timestamp
                )} | ${getFormatedDate(item.timestamp)}`}</span>
              </div>
            </div>
          ) : (
            <div key={item.id} className="incoming_msg">
              <div className="incoming_msg_img">
                <img src={item.avatar || avatar} alt="Partner" />
              </div>
              <div className="received_msg">
                <div className="received_withd_msg">
                  <p>{item.text}</p>
                  <span className="time_date">{`${getFormatedTime(
                    item.timestamp
                  )} | ${getFormatedDate(item.timestamp)}`}</span>
                </div>
              </div>
            </div>
          )
        )}
      </div>
      <div className="type_msg">
        <div className="input_msg_write">
          <input
            type="text"
            className="write_msg"
            value={message.text}
            onChange={event =>
              setMessage({ text: event.target.value, sending: false })
            }
            placeholder="Type a message"
          />
          <button className="msg_send_btn" type="button">
            <i className="fa fa-paper-plane-o" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

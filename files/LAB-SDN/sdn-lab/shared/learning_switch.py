"""Lab SDN: a learning switch as an OS-Ken (Ryu) application.

As provided, this application behaves like a hub: every packet goes to the
controller and is flooded. Your job is the block marked YOUR CODE (about 6 lines).
Run it on c0 with:   cd /shared && osken-manager learning_switch.py
"""
from os_ken.base import app_manager
from os_ken.controller import ofp_event
from os_ken.controller.handler import CONFIG_DISPATCHER, MAIN_DISPATCHER, set_ev_cls
from os_ken.lib.packet import packet, ethernet
from os_ken.ofproto import ofproto_v1_3

IDLE_TIMEOUT = 30  # seconds


class LearningSwitch(app_manager.OSKenApp):
    OFP_VERSIONS = [ofproto_v1_3.OFP_VERSION]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.mac_to_port = {}  # {datapath id: {MAC address: port}}

    def add_flow(self, dp, priority, match, actions, idle_timeout=0):
        ofp, parser = dp.ofproto, dp.ofproto_parser
        inst = [parser.OFPInstructionActions(ofp.OFPIT_APPLY_ACTIONS, actions)]
        dp.send_msg(parser.OFPFlowMod(datapath=dp, priority=priority, match=match,
                                      instructions=inst, idle_timeout=idle_timeout))

    @set_ev_cls(ofp_event.EventOFPSwitchFeatures, CONFIG_DISPATCHER)
    def switch_connected(self, ev):
        """A switch connected: install the table-miss entry (send to the controller)."""
        dp = ev.msg.datapath
        ofp, parser = dp.ofproto, dp.ofproto_parser
        self.add_flow(dp, 0, parser.OFPMatch(),
                      [parser.OFPActionOutput(ofp.OFPP_CONTROLLER, ofp.OFPCML_NO_BUFFER)])
        self.logger.info("switch s%d connected", dp.id)

    @set_ev_cls(ofp_event.EventOFPPacketIn, MAIN_DISPATCHER)
    def packet_in(self, ev):
        msg = ev.msg
        dp = msg.datapath
        ofp, parser = dp.ofproto, dp.ofproto_parser
        in_port = msg.match["in_port"]
        eth = packet.Packet(msg.data).get_protocols(ethernet.ethernet)[0]
        table = self.mac_to_port.setdefault(dp.id, {})

        # --- YOUR CODE (about 6 lines) -----------------------------------------
        # 1. Learn: remember that eth.src is reachable through in_port
        #    (use the dictionary `table`).
        # 2. Look up eth.dst: if known, out_port is its port; otherwise flood
        #    (ofp.OFPP_FLOOD).
        # 3. If the destination is known, install a rule with self.add_flow():
        #    priority 1, match on in_port and eth_dst (parser.OFPMatch(...)),
        #    the same actions, and idle_timeout=IDLE_TIMEOUT.
        out_port = ofp.OFPP_FLOOD  # replace: today every packet is flooded (a hub)
        actions = [parser.OFPActionOutput(out_port)]
        # -----------------------------------------------------------------------

        self.logger.info("packet-in s%d port %d %s -> %s: %s", dp.id, in_port, eth.src, eth.dst,
                         "flood" if out_port == ofp.OFPP_FLOOD else "port %d" % out_port)
        # 4. Send this packet out (packet-out).
        dp.send_msg(parser.OFPPacketOut(datapath=dp, buffer_id=ofp.OFP_NO_BUFFER, in_port=in_port,
                                        actions=actions, data=msg.data))
